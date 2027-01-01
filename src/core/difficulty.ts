/**
 * Levels beyond the catalog (Architecture.md, A13). The parents choose them per
 * type; `raise()` turns a question of the catalog into a harder one. It happens
 * while playing, so questions of a catalog of one's own get harder, too.
 */
import { countWord } from './board.ts';
import { buildMaze, wayBetween } from './maze.ts';
import { createRng, shuffle } from './random.ts';
import type { Rng } from './random.ts';
import { questionSeed, STICKERS } from './round.ts';
import type { Pic, Question, QuestionOf, QuestionType, TypeLevel } from './types.ts';

/** Prompts of the catalog may name the numbers or things that `raise()` changes. */
export const ADD_PROMPT = 'Wie viele sind es zusammen?';
export const MEMORY_PROMPT = 'Findet alle Paare!';
const capital = (word: string) => word[0].toLocaleUpperCase('de') + word.slice(1);
export const hearPrompt = (n: number) => `Wo ist die ${capital(countWord(n))}?`;
export const bigNumberFact = (n: number) => `${capital(countWord(n))}! Das ist schon eine große Zahl.`;

/** All numbers the two texts above are needed for. */
export const BIG_NUMBERS: readonly number[] = Array.from({ length: 10 }, (_, i) => 11 + i);

/** First value for level 3, second one for level 4. */
type Steps<T> = readonly [T, T];

interface Raise<T extends QuestionType> {
  /** What the levels mean, for the parents. */
  note: string;
  raise: (question: QuestionOf<T>, step: 0 | 1, rng: Rng) => QuestionOf<T>;
}

const between = (rng: Rng, [min, max]: readonly [number, number]) => min + Math.floor(rng() * (max - min + 1));

const TOTALS: Steps<readonly [number, number]> = [[11, 15], [16, 20]];
/** The smaller side; the other one has just one more. */
const SMALLER: Steps<readonly [number, number]> = [[6, 9], [10, 14]];
const PAIRS: Steps<number> = [8, 10];
const MOVES: Steps<number> = [10, 16];
const MAZES: Steps<{ cols: number; rows: number; tries: number }> = [{ cols: 9, rows: 6, tries: 3 }, { cols: 11, rows: 7, tries: 12 }];
const CUTS: Steps<{ cols: number; rows: number }> = [{ cols: 4, rows: 3 }, { cols: 4, rows: 4 }];
/** Not 7 or 10: three lines can only alternate their crossings, and after six (or nine) a line is back where it began. */
const KNOTS: Steps<number> = [6, 9];

/** Four numbers in a row: only exact counting helps. */
function closeOptions(right: number, rng: Rng): number[] {
  const first = Math.min(right - Math.floor(rng() * 4), 17);
  return [0, 1, 2, 3].map((i) => first + i);
}

const look = (pic: Pic) => pic.emoji.replaceAll('\uFE0F', '');

const RAISE: { [T in QuestionType]?: Raise<T> } = {
  number: {
    note: 'Sehr schwer: Zahlen von 11 bis 15. Profi: von 16 bis 20.',
    raise: ({ spoken, ...question }, step, rng) => {
      const count = between(rng, TOTALS[step]);
      const text = question.mode === 'hear' ? { prompt: hearPrompt(count) } : spoken === undefined ? {} : { spoken };
      return { ...question, ...text, count, options: closeOptions(count, rng), fact: bigNumberFact(count) };
    },
  },
  add: {
    note: 'Sehr schwer: Summen von 11 bis 15. Profi: von 16 bis 20.',
    raise: ({ spoken, ...question }, step, rng) => {
      const sum = between(rng, TOTALS[step]);
      // At most ten on each side, and never just one or two: those need no counting.
      const a = between(rng, [Math.max(3, sum - 10), Math.min(10, sum - 3)]);
      return { ...question, prompt: ADD_PROMPT, a, b: sum - a, options: closeOptions(sum, rng), fact: bigNumberFact(sum) };
    },
  },
  compare: {
    note: 'Auf einer Seite ist nur eins mehr. Sehr schwer: bis 10. Profi: bis 15.',
    raise: ({ fact, ...question }, step, rng) => {
      const less = between(rng, SMALLER[step]);
      const [left, right] = rng() < 0.5 ? [less, less + 1] : [less + 1, less];
      return { ...question, left, right };
    },
  },
  memory: {
    note: `Sehr schwer: ${PAIRS[0]} Paare. Profi: ${PAIRS[1]} Paare.`,
    raise: ({ spoken, ...question }, step, rng) => {
      const taken = new Set(question.pics.flatMap((pic) => [look(pic), pic.name.toLocaleLowerCase('de')]));
      const more = STICKERS.filter((pic) => !taken.has(look(pic)) && !taken.has(pic.name.toLocaleLowerCase('de')));
      return { ...question, prompt: MEMORY_PROMPT, pics: [...question.pics, ...shuffle(more, rng)].slice(0, PAIRS[step]) };
    },
  },
  slide: {
    note: `9 Felder. Sehr schwer: ${MOVES[0]} Züge entfernt. Profi: ${MOVES[1]} Züge.`,
    raise: (question, step) => ({ ...question, cols: 3, rows: 3, moves: MOVES[step] }),
  },
  maze: {
    note: `Jedes Mal ein neues Labyrinth. Sehr schwer: ${MAZES[0].cols}\u00A0×\u00A0${MAZES[0].rows} Felder. Profi: ${MAZES[1].cols}\u00A0×\u00A0${MAZES[1].rows}.`,
    raise: (question, step, rng) => {
      const { cols, rows, tries } = MAZES[step];
      const length = (seed: number) => {
        const maze = buildMaze(cols, rows, seed);
        return wayBetween(maze, maze.start, maze.goal).length;
      };
      const seeds = Array.from({ length: tries }, () => Math.floor(rng() * 2 ** 31)).map((seed) => ({ seed, way: length(seed) }));
      const { seed } = seeds.reduce((best, other) => (other.way > best.way ? other : best));
      return { ...question, cols, rows, seed };
    },
  },
  jigsaw: {
    note: `Sehr schwer: ${CUTS[0].cols * CUTS[0].rows} Teile. Profi: ${CUTS[1].cols * CUTS[1].rows} Teile.`,
    raise: (question, step) => ({ ...question, ...CUTS[step] }),
  },
  tangle: {
    note: 'Die Linien kreuzen sich öfter.',
    raise: (question, step, rng) => ({ ...question, knots: KNOTS[step], seed: Math.floor(rng() * 2 ** 31) }),
  },
};

/** Highest level the parents can choose for a type. */
export const maxLevel = (type: QuestionType): TypeLevel => (RAISE[type] ? 4 : 2);

/** What the levels beyond the catalog mean; empty if the type has none. */
export const levelNote = (type: QuestionType): string => RAISE[type]?.note ?? '';

/** The question as it is played. Levels up to 2 only select questions and change none. Same seed, same question. */
export function raise(question: Question, level: TypeLevel | undefined, seed: number): Question {
  const entry = RAISE[question.type] as Raise<QuestionType> | undefined;
  if (!entry || level === undefined || level < 3) return question;
  return entry.raise(question, level === 3 ? 0 : 1, createRng(questionSeed(seed, 'raise')));
}
