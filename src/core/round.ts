/** Which questions a round consists of, and what the team gets for it. */
import { createRng, shuffle } from './random.ts';
import type { Pic, Question, QuestionType, Round, Settings } from './types.ts';

export type Selection = Pick<Settings, 'level' | 'typeLevels' | 'disabledTypes' | 'disabledIds'> & { only: QuestionType | null };

export type RoundOptions = Selection & {
  length: number;
  /** How often each question was solved so far. */
  solved: Record<string, number>;
  seed: number;
};

/** All questions that may appear with the current settings. */
export function playable(questions: readonly Question[], { level, typeLevels, disabledTypes, disabledIds, only }: Selection): Question[] {
  const fits = (q: Question) => {
    const wanted = typeLevels[q.type] ?? level;
    // Beyond the catalog every question is made harder, the easy ones, too.
    return wanted === 0 || wanted > 2 || q.level === wanted;
  };
  return questions.filter((q) => fits(q)
    && (only === null || q.type === only)
    && !disabledTypes.includes(q.type) && !disabledIds.includes(q.id));
}

/**
 * Rarely solved questions first, spread evenly over the types, easy ones at
 * the beginning. The round gets shorter if there are too few questions.
 */
export function createRound(questions: readonly Question[], options: RoundOptions): Round {
  const { length, only, solved, seed, typeLevels } = options;
  const rng = createRng(seed);
  const times = (q: Question) => solved[q.id] ?? 0;
  const pool = shuffle(playable(questions, options), rng).sort((a, b) => times(a) - times(b));

  // One question per type and pass; within a pass the rarest types come first.
  const perType = new Map<QuestionType, number>();
  const ranked = pool.map((question) => {
    const pass = perType.get(question.type) ?? 0;
    perType.set(question.type, pass + 1);
    return { question, pass };
  });
  const chosen = ranked.sort((a, b) => a.pass - b.pass).slice(0, length).map((r) => r.question);

  const level = (q: Question) => typeLevels[q.type] ?? q.level;
  const byLevel = shuffle(chosen, rng).sort((a, b) => level(a) - level(b));
  return { ids: separateTypes(byLevel).map((q) => q.id), position: 0, seed, only };
}

/** Keeps the order as far as possible, but avoids the same type twice in a row. */
function separateTypes(questions: Question[]): Question[] {
  const left = [...questions];
  const out: Question[] = [];
  const count = (type: QuestionType) => left.filter((q) => q.type === type).length;
  /** Can the rest still be separated once `next` has been taken? */
  const leavesWayOut = (next: Question) => {
    const rest = left.length - 1;
    return left.every((q) => (q.type === next.type
      ? count(q.type) - 1 <= Math.floor(rest / 2)
      : count(q.type) <= Math.ceil(rest / 2)));
  };
  while (left.length > 0) {
    const others = left.filter((q) => q.type !== out.at(-1)?.type);
    const next = others.find(leavesWayOut) ?? others[0] ?? left[0];
    left.splice(left.indexOf(next), 1);
    out.push(next);
  }
  return out;
}

/**
 * Exchanges the current question for one that is not part of the round. If
 * there is none, the round gets shorter; null if nothing is left of it.
 */
export function skipQuestion(round: Round, questions: readonly Question[], selection: Omit<Selection, 'only'>): Round | null {
  const id = round.ids[round.position];
  const typeOf = new Map(questions.map((q) => [q.id, q.type]));
  const spare = playable(questions, { ...selection, only: round.only }).filter((q) => !round.ids.includes(q.id));
  const nearby = [-1, 0, 1].map((step) => typeOf.get(round.ids[round.position + step]));
  const used = new Set(round.ids.map((other) => typeOf.get(other)));
  const choices = [
    spare.filter((q) => !used.has(q.type)),
    spare.filter((q) => !nearby.includes(q.type)),
    spare,
  ].find((list) => list.length > 0) ?? [];

  const ids = [...round.ids];
  if (choices.length === 0) ids.splice(round.position, 1);
  else {
    // Always the next one of a fixed order: skipping again and again shows them all.
    const rank = (key: string) => questionSeed(round.seed, key);
    const sorted = [...choices].sort((a, b) => rank(a.id) - rank(b.id));
    ids[round.position] = (sorted.find((q) => rank(q.id) > rank(id)) ?? sorted[0]).id;
  }
  return ids.length > 0 ? { ...round, ids } : null;
}

export function isFinished(round: Round): boolean {
  return round.position >= round.ids.length;
}

/** Seed for the arrangement of one question (FNV-1a), stable across reloads. */
export function questionSeed(seed: number, id: string): number {
  let hash = (0x811c9dc5 ^ seed) >>> 0;
  for (let i = 0; i < id.length; i += 1) hash = Math.imul(hash ^ id.charCodeAt(i), 0x01000193) >>> 0;
  return hash;
}

const sticker = (emoji: string, name: string): Pic => ({ emoji, name });

/** One of them per finished round, in the order of the album. */
export const STICKERS: readonly Pic[] = [
  sticker('🦁', 'Löwe'), sticker('🐘', 'Elefant'), sticker('🦒', 'Giraffe'), sticker('🐼', 'Panda'),
  sticker('🐨', 'Koala'), sticker('🐯', 'Tiger'), sticker('🐸', 'Frosch'), sticker('🐧', 'Pinguin'),
  sticker('🦉', 'Eule'), sticker('🦋', 'Schmetterling'), sticker('🐞', 'Marienkäfer'), sticker('🐢', 'Schildkröte'),
  sticker('🐬', 'Delfin'), sticker('🐙', 'Krake'), sticker('🦀', 'Krebs'), sticker('🦖', 'Dinosaurier'),
  sticker('🦔', 'Igel'), sticker('🐿️', 'Eichhörnchen'), sticker('🦄', 'Einhorn'), sticker('🐝', 'Biene'),
  sticker('🦓', 'Zebra'), sticker('🦘', 'Känguru'), sticker('🦥', 'Faultier'), sticker('🦩', 'Flamingo'),
  sticker('🐳', 'Wal'), sticker('🚀', 'Rakete'), sticker('🚒', 'Feuerwehrauto'), sticker('🚜', 'Traktor'),
  sticker('🚂', 'Lokomotive'), sticker('🚁', 'Hubschrauber'), sticker('🚓', 'Polizeiauto'), sticker('🚲', 'Fahrrad'),
  sticker('⛵', 'Segelboot'), sticker('🛸', 'Ufo'), sticker('🚌', 'Bus'), sticker('🎈', 'Luftballon'),
  sticker('🌈', 'Regenbogen'), sticker('🌻', 'Sonnenblume'), sticker('🍓', 'Erdbeere'), sticker('🍉', 'Wassermelone'),
  sticker('🍦', 'Eis'), sticker('🧁', 'Muffin'), sticker('👑', 'Krone'), sticker('🥁', 'Trommel'),
  sticker('🎸', 'Gitarre'), sticker('🪁', 'Drachen'), sticker('⛄', 'Schneemann'), sticker('⚽', 'Fußball'),
];

/** A sticker the team does not have yet; once the album is full, any of them. */
export function nextSticker(owned: readonly string[], seed: number): Pic {
  const missing = STICKERS.filter((s) => !owned.includes(s.emoji));
  const choices = missing.length > 0 ? missing : STICKERS;
  return choices[Math.floor(createRng(seed)() * choices.length)];
}
