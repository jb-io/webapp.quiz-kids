/**
 * Everything the app ever says. Texts are recorded in advance (Architecture.md,
 * A12), so each one must be listed by `spokenTexts()`: a test compares the list
 * with the recordings. After a change: `npm run voice`.
 */
import { countWord } from './board.ts';
import { ADD_PROMPT, BIG_NUMBERS, MEMORY_PROMPT, bigNumberFact, hearPrompt } from './difficulty.ts';
import { TYPE_LABELS } from './labels.ts';
import { STICKERS } from './round.ts';
import { DEAD_ENDS } from './tangle.ts';
import type { Catalog, Question } from './types.ts';

export const HELLO = 'Hallo, ich bin Fips! Tippt auf den großen Knopf, dann geht es los.';
export const NOTHING_LEFT = 'Hier gibt es gerade keine Aufgaben. Holt bitte einen Erwachsenen!';
export const VOICE_TEST = 'Hallo, ich bin Fips! Könnt ihr mich gut verstehen?';
export const CHOOSE = 'Was wollt ihr spielen?';
export const FINISHED = 'Geschafft!';
export const OPEN_CHEST = 'Ihr seid am Ziel! Tippt auf die Schatztruhe.';

export const PRAISE = [
  'Super!', 'Das habt ihr zusammen geschafft!', 'Toll gemacht!', 'Hurra, richtig!',
  'Ihr seid ein starkes Team!', 'Prima!', 'Klasse!', 'Zusammen seid ihr richtig schlau!', 'Wunderbar!',
];
export const COMFORT = [
  'Fast! Probiert es noch mal.', 'Schaut noch mal genau hin.', 'Das war knapp. Noch ein Versuch!',
  'Macht nichts! Weiter geht’s.', 'Helft euch gegenseitig!',
];

export const promptText = (question: Question) => question.spoken ?? question.prompt;
export const letterText = (letter: string, name: string) => `${letter} wie ${name}`;
export const stickerText = (name: string) => `Ein neuer Sticker für euer Album: ${name}!`;

export function albumText(stickers: number): string {
  if (stickers === 0) return 'Euer Stickeralbum ist noch leer. Spielt eine Runde, dann bekommt ihr einen Sticker!';
  // More than there are pictures: some came twice.
  if (stickers > STICKERS.length) return 'Euer Stickeralbum. So viele Sticker!';
  return `Euer Stickeralbum. Ihr habt schon ${stickers === 1 ? 'einen' : stickers} Sticker!`;
}

const HOURS = ['zwölf', 'eins', 'zwei', 'drei', 'vier', 'fünf', 'sechs', 'sieben', 'acht', 'neun', 'zehn', 'elf'];

/** "drei Uhr", "halb vier" */
export function timeWords(hour: number, minute: number): string {
  if (minute === 30) return `halb ${HOURS[(hour + 1) % 12]}`;
  return hour % 12 === 1 ? 'ein Uhr' : `${HOURS[hour % 12]} Uhr`;
}

/** Names of all pictures, wherever they are in a question. */
function namesIn(value: unknown): string[] {
  if (value === null || typeof value !== 'object') return [];
  if ('emoji' in value && 'name' in value) return [String(value.name)];
  return Object.values(value).flatMap(namesIn);
}

export function spokenTexts(catalog: Catalog): string[] {
  const range = (n: number) => Array.from({ length: n }, (_, i) => i);
  return [...new Set([
    HELLO, NOTHING_LEFT, VOICE_TEST, CHOOSE, FINISHED, OPEN_CHEST, ...PRAISE, ...COMFORT,
    ...Object.values(TYPE_LABELS).map(({ name }) => name),
    ...range(20).map((i) => countWord(i + 1)),
    ADD_PROMPT, MEMORY_PROMPT, ...BIG_NUMBERS.flatMap((n) => [hearPrompt(n), bigNumberFact(n)]),
    ...range(12).flatMap((hour) => [timeWords(hour, 0), timeWords(hour, 30)]),
    ...range(STICKERS.length + 2).map(albumText),
    ...STICKERS.flatMap(({ name }) => [name, stickerText(name)]),
    ...DEAD_ENDS.map(({ name }) => name),
    ...catalog.questions.flatMap((question) => [
      promptText(question), question.fact ?? '', ...namesIn(question),
      ...(question.type === 'noise' ? [question.noise] : []),
      ...(question.type === 'letters' ? question.pairs.flatMap(({ letter, pic }) => [letter, letterText(letter, pic.name)]) : []),
    ]),
  ])].filter(Boolean);
}
