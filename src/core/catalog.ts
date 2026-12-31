/**
 * `normalizeCatalog()` — the only entrance for foreign catalogs
 * (Architecture.md, A6). Strict on purpose: the players cannot read, so nobody
 * would notice a broken question. Nothing is repaired; unknown fields are dropped.
 */
import { TYPE_LABELS } from './labels.ts';
import { FIGURE_IDS, GLYPH_IDS, PICTURE_IDS, SCENE_IDS } from './types.ts';
import type { Catalog, Pic, Question, QuestionType } from './types.ts';

type Raw = Record<string, unknown>;

const MAX_PROMPT = 80;
const MAX_SPOKEN = 200;
const MAX_NAME = 40;
/** So many faults are listed in one error message. */
const MAX_LISTED = 5;

const NUMBER_WORDS = ['null', 'eins', 'zwei', 'drei', 'vier', 'fünf', 'sechs', 'sieben', 'acht', 'neun', 'zehn'];

/** Throws with a German message that names the faulty questions. */
export function normalizeCatalog(raw: unknown): Catalog {
  if (!isRaw(raw)) throw new Error('Das ist kein gültiger Fragenkatalog.');
  if (raw.version !== 1) {
    throw new Error(typeof raw.version === 'number' && raw.version > 1
      ? 'Der Katalog stammt aus einer neueren Fassung der App.'
      : 'Dem Katalog fehlt die Angabe "version": 1.');
  }
  if (!Array.isArray(raw.questions)) throw new Error('Der Katalog enthält keine Fragenliste (questions).');
  if (raw.questions.length === 0) throw new Error('Der Katalog enthält keine Fragen.');
  const title = text(raw.title);
  if (title === '' || title.length > 60) throw new Error('Der Katalog braucht einen Titel (title) mit höchstens 60 Zeichen.');

  const faults: string[] = [];
  const seen = new Set<string>();
  const questions = raw.questions.map((entry: unknown, index) => {
    const { question, problems } = readQuestion(entry);
    const id = isRaw(entry) ? text(entry.id) : '';
    if (id !== '' && seen.has(id)) problems.push('Diese id kommt mehrfach vor.');
    seen.add(id);
    faults.push(...problems.map((p) => `${id === '' ? `Frage Nr. ${index + 1}` : `Frage „${id}“`}: ${p}`));
    return question;
  });
  if (faults.length > 0) {
    const more = faults.length - MAX_LISTED;
    throw new Error([...faults.slice(0, MAX_LISTED), ...(more > 0 ? [`… und ${more} weitere Mängel.`] : [])].join('\n'));
  }
  return { version: 1, title, questions };
}

/** All faults of a single question, in German; empty if it can be played. */
export function checkQuestion(raw: unknown): string[] {
  return readQuestion(raw).problems;
}

/** `question` holds only known fields and is valid only if there are no `problems`. */
function readQuestion(raw: unknown): { question: Question; problems: string[] } {
  if (!isRaw(raw)) return { question: {} as Question, problems: ['Der Eintrag ist keine Frage.'] };

  const problems: string[] = [];
  const need = (ok: boolean, message: string) => { if (!ok) problems.push(message); };

  const int = (field: string, min: number, max: number): number => {
    const value = raw[field];
    need(isInt(value, min, max), `${field} muss eine ganze Zahl von ${min} bis ${max} sein.`);
    return value as number;
  };
  const oneOf = <T extends string | number>(field: string, allowed: readonly T[]): T => {
    need(allowed.includes(raw[field] as T), `${field} muss einer dieser Werte sein: ${allowed.join(', ')}.`);
    return raw[field] as T;
  };
  const optional = (field: 'spoken' | 'fact'): { [key: string]: string } => {
    if (raw[field] === undefined) return {};
    const value = text(raw[field]);
    need(value !== '' && value.length <= MAX_SPOKEN, `${field} muss ein Text mit höchstens ${MAX_SPOKEN} Zeichen sein.`);
    need(!hasEmoji(value), `${field} enthält ein Emoji, das lässt sich nicht vorlesen.`);
    return { [field]: value };
  };
  const readPic = (value: unknown, where: string): Pic => {
    const source = isRaw(value) ? value : {};
    const emoji = text(source.emoji);
    const name = text(source.name);
    const fault = emojiFault(emoji);
    need(fault === '', `${where}: ${fault}`);
    need(name !== '' && name.length <= MAX_NAME && !hasEmoji(name), `${where}: Es fehlt ein Name mit höchstens ${MAX_NAME} Zeichen.`);
    return { emoji, name };
  };
  const pic = (field: string) => readPic(raw[field], field);
  const readPics = (value: unknown, where: string, min: number, max: number): Pic[] => {
    const entries = list(value);
    need(entries.length >= min && entries.length <= max, `${where} braucht ${range(min, max)} Bilder.`);
    return entries.map((entry, i) => readPic(entry, `${where} ${i + 1}`));
  };
  const pics = (field: string, min: number, max: number) => readPics(raw[field], field, min, max);
  /** Two pictures with one look or one name cannot be told apart. */
  const distinct = (...all: Pic[]) => {
    need(isDistinct(all.map(look)), 'Ein Bild kommt doppelt vor.');
    need(isDistinct(all.map((p) => p.name.toLocaleLowerCase('de'))), 'Zwei Bilder haben denselben Namen.');
  };
  const options = (answer: number): number[] => {
    const values = list(raw.options);
    need(values.length >= 3 && values.length <= 4, 'options braucht 3 oder 4 Zahlen.');
    need(values.every((v) => isInt(v, 0, 10)), 'options darf nur ganze Zahlen von 0 bis 10 enthalten.');
    need(isDistinct(values), 'In options kommt eine Zahl doppelt vor.');
    need(values.includes(answer), 'Die richtige Antwort fehlt in options.');
    return values as number[];
  };

  const id = text(raw.id);
  const prompt = text(raw.prompt);
  need(/^[a-z0-9]+(-[a-z0-9]+)*$/.test(id) && id.length <= 60, 'id darf nur Kleinbuchstaben, Ziffern und einzelne Bindestriche enthalten.');
  need(prompt !== '' && prompt.length <= MAX_PROMPT, `prompt muss ein Text mit höchstens ${MAX_PROMPT} Zeichen sein.`);
  need(!hasEmoji(prompt), 'prompt enthält ein Emoji, das lässt sich nicht vorlesen.');
  const base = { id, prompt, ...optional('spoken'), level: oneOf('level', [1, 2] as const), ...optional('fact') };

  const type = raw.type as QuestionType;
  if (typeof type !== 'string' || !Object.hasOwn(TYPE_LABELS, type)) {
    problems.push(`Den Fragetyp „${String(raw.type)}“ gibt es nicht.`);
    return { question: {} as Question, problems };
  }

  const build = (): Question => {
    switch (type) {
      case 'number': {
        const mode = oneOf('mode', ['count', 'hear'] as const);
        const count = int('count', 1, 10);
        if (mode === 'hear' && isInt(count, 1, 10)) {
          need(!/\d/.test(prompt), 'prompt darf die gesuchte Zahl nicht als Ziffer zeigen.');
          need(words(text(raw.spoken) || prompt).includes(NUMBER_WORDS[count]), `Vorgelesen werden muss das Wort „${NUMBER_WORDS[count]}“.`);
        }
        return { ...base, type, mode, count, pic: pic('pic'), options: options(count) };
      }
      case 'add': {
        const a = int('a', 1, 9);
        const b = int('b', 1, 9);
        need(!(a + b > 10), 'Die Summe darf höchstens 10 sein.');
        return { ...base, type, a, b, pic: pic('pic'), options: options(a + b) };
      }
      case 'compare': {
        const left = int('left', 1, 10);
        const right = int('right', 1, 10);
        need(left !== right, 'Beide Seiten sind gleich groß.');
        return { ...base, type, pic: pic('pic'), left, right, ask: oneOf('ask', ['more', 'less'] as const) };
      }
      case 'pattern': {
        const row = pics('row', 4, 7);
        const answer = pic('answer');
        const wrong = pics('wrong', 2, 3);
        distinct(answer, ...wrong);
        const period = periodOf(row.map(look));
        need(period > 0, 'Die Reihe zeigt keine Regel aus 2 oder 3 Bildern, die sich mindestens zweimal ganz wiederholt.');
        need(period === 0 || look(row[row.length - period]) === look(answer), 'Die Antwort setzt die Reihe nicht fort.');
        return { ...base, type, row, answer, wrong };
      }
      case 'oddone': {
        const same = pics('same', 3, 3);
        const odd = pic('odd');
        distinct(...same, odd);
        return { ...base, type, same, odd };
      }
      case 'rhyme': {
        const word = pic('word');
        const answer = pic('answer');
        const wrong = pics('wrong', 2, 3);
        distinct(word, answer, ...wrong);
        return { ...base, type, word, answer, wrong };
      }
      case 'noise': {
        const noise = text(raw.noise);
        need(noise !== '' && noise.length <= MAX_NAME && !hasEmoji(noise), `noise muss ein Text mit höchstens ${MAX_NAME} Zeichen sein.`);
        const answer = pic('answer');
        const wrong = pics('wrong', 2, 3);
        distinct(answer, ...wrong);
        return { ...base, type, noise, answer, wrong };
      }
      case 'findall': {
        const right = pics('right', 3, 5);
        const wrong = pics('wrong', 3, 6);
        distinct(...right, ...wrong);
        return { ...base, type, right, wrong };
      }
      case 'yesno':
        need(typeof raw.correct === 'boolean', 'correct muss true oder false sein.');
        return { ...base, type, pic: pic('pic'), correct: raw.correct === true };
      case 'memory': {
        const cards = pics('pics', 3, 6);
        distinct(...cards);
        return { ...base, type, pics: cards };
      }
      case 'letters': {
        const entries = list(raw.pairs).map((entry) => (isRaw(entry) ? entry : {}));
        need(entries.length >= 3 && entries.length <= 4, 'pairs braucht 3 oder 4 Paare.');
        const pairs = entries.map((entry, i) => ({ letter: text(entry.letter), pic: readPic(entry.pic, `pairs ${i + 1}`) }));
        for (const pair of pairs) {
          need(/^[A-ZÄÖÜ]$/.test(pair.letter), 'letter muss genau ein Großbuchstabe sein.');
          need(pair.pic.name.toLocaleUpperCase('de').startsWith(pair.letter), `„${pair.pic.name}“ fängt nicht mit ${pair.letter} an.`);
        }
        need(isDistinct(pairs.map((p) => p.letter)), 'Ein Buchstabe kommt doppelt vor.');
        distinct(...pairs.map((p) => p.pic));
        return { ...base, type, pairs };
      }
      case 'shadow': {
        const shapes = pics('pics', 3, 5);
        distinct(...shapes);
        return { ...base, type, pics: shapes };
      }
      case 'sort': {
        const entries = list(raw.groups).map((entry) => (isRaw(entry) ? entry : {}));
        need(entries.length >= 2 && entries.length <= 3, 'groups braucht 2 oder 3 Gruppen.');
        const groups = entries.map((entry, i) => ({
          pic: readPic(entry.pic, `groups ${i + 1}`),
          items: readPics(entry.items, `groups ${i + 1} items`, 2, 4),
        }));
        distinct(...groups.flatMap((g) => [g.pic, ...g.items]));
        return { ...base, type, groups };
      }
      case 'order': {
        const mode = oneOf('mode', ['size', 'story'] as const);
        const items = pics('items', 3, 5);
        if (mode === 'size') need(new Set(items.map(look)).size <= 1, 'Bei mode „size“ müssen alle Bilder gleich sein.');
        else distinct(...items);
        return { ...base, type, mode, items };
      }
      case 'jigsaw':
        return { ...base, type, picture: oneOf('picture', PICTURE_IDS), cols: int('cols', 2, 3), rows: int('rows', 2, 3) };
      case 'slide': {
        const cols = int('cols', 2, 3);
        const rows = int('rows', 2, 3);
        // No position of the 2x2 puzzle is further than six moves away.
        return { ...base, type, picture: oneOf('picture', PICTURE_IDS), cols, rows, moves: int('moves', 2, cols * rows === 4 ? 6 : 8) };
      }
      case 'clock':
        return { ...base, type, hour: int('hour', 1, 12), minute: oneOf('minute', [0, 30] as const), pic: pic('pic') };
      case 'differences':
        return { ...base, type, scene: oneOf('scene', SCENE_IDS), count: int('count', 3, 5) };
      case 'maze': {
        const hero = pic('hero');
        const goal = pic('goal');
        distinct(hero, goal);
        return { ...base, type, hero, goal, cols: int('cols', 4, 8), rows: int('rows', 3, 5), seed: int('seed', 0, 2 ** 31 - 1) };
      }
      case 'tangle': {
        const heroes = pics('heroes', 3, 4);
        const goal = pic('goal');
        distinct(...heroes, goal);
        return { ...base, type, heroes, goal, answer: int('answer', 0, Math.max(heroes.length, 1) - 1), seed: int('seed', 0, 2 ** 31 - 1) };
      }
      case 'dots':
        return { ...base, type, figure: oneOf('figure', FIGURE_IDS) };
      case 'trace':
        return { ...base, type, glyph: oneOf('glyph', GLYPH_IDS) };
    }
  };
  const question = build();
  return { question, problems };
}

/* ---------------------------------------------------------------- helpers */

const isRaw = (value: unknown): value is Raw => typeof value === 'object' && value !== null && !Array.isArray(value);
const list = (value: unknown): unknown[] => (Array.isArray(value) ? value : []);
const text = (value: unknown): string => (typeof value === 'string' ? value.trim() : '');
const isInt = (value: unknown, min: number, max: number) => Number.isInteger(value) && (value as number) >= min && (value as number) <= max;
const isDistinct = (values: unknown[]) => new Set(values).size === values.length;
const range = (min: number, max: number) => (min === max ? `${min}` : `${min} bis ${max}`);
const words = (value: string) => value.toLocaleLowerCase('de').split(/[^\p{L}]+/u);
/** With or without variation selector it is the same picture. */
const look = (pic: Pic) => pic.emoji.replaceAll('\uFE0F', '');
const hasEmoji = (value: string) => /\p{Extended_Pictographic}|\p{Regional_Indicator}|\u20E3/u.test(value);

/** Length of the shortest rule (2 or 3) that is visible at least twice in full, else 0. */
function periodOf(row: string[]): number {
  if (new Set(row).size < 2) return 0;
  return [2, 3].find((p) => row.length >= 2 * p && row.every((entry, i) => i < p || entry === row[i - p])) ?? 0;
}

function emojiFault(emoji: string): string {
  if (emoji === '') return 'Es fehlt ein Emoji.';
  const match = /^(\p{Extended_Pictographic})(\uFE0F?)\p{Emoji_Modifier}?$/u.exec(emoji);
  if (!match) return `„${emoji}“ ist nicht genau ein einfaches Emoji.`;
  if (isAfterEmoji12(match[1].codePointAt(0)!)) return `„${emoji}“ ist zu neu für ältere Tablets.`;
  if (match[2] === '' && !/^\p{Emoji_Presentation}/u.test(emoji)) return `„${emoji}“ braucht das Zeichen U+FE0F, sonst erscheint es schwarz-weiß.`;
  return '';
}

/** Code points that became emoji with version 13 or later (gaps between older ones). */
const NEWER: [number, number][] = [
  [0x1F6D6, 0x1F6DF], [0x1F6FB, 0x1F6FF], [0x1F7F0, 0x1F7FF], [0x1F90C, 0x1F90C],
  [0x1F972, 0x1F972], [0x1F977, 0x1F979], [0x1F9A3, 0x1F9A4], [0x1F9AB, 0x1F9AD], [0x1F9CB, 0x1F9CC],
  [0x1FA74, 0x1FA77], [0x1FA7B, 0x1FA7F], [0x1FA83, 0x1FA8F], [0x1FA96, 0x1FAFF],
];

function isAfterEmoji12(code: number): boolean {
  return NEWER.some(([from, to]) => code >= from && code <= to);
}
