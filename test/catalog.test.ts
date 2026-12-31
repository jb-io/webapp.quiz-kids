import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

import { checkQuestion, normalizeCatalog } from '../src/core/catalog.ts';
import { QUESTION_TYPES } from '../src/core/labels.ts';
import { FIGURE_IDS, PICTURE_IDS, SCENE_IDS } from '../src/core/types.ts';
import type { QuestionOf, QuestionType } from '../src/core/types.ts';

const raw = JSON.parse(readFileSync(new URL('../src/catalog/katalog.json', import.meta.url), 'utf8'));
const { questions } = normalizeCatalog(raw);
const ofType = <T extends QuestionType>(type: T) => questions.filter((q): q is QuestionOf<T> => q.type === type);

type Loose = Record<string, unknown>;
/** A valid question of the catalog with some fields replaced. */
const variant = (type: QuestionType, change: Loose = {}): Loose => ({ ...structuredClone(raw.questions.find((q: Loose) => q.type === type)), ...change });
const catalogOf = (...entries: unknown[]) => ({ version: 1, title: 'Test', questions: entries });
const APPLE = { emoji: '🍎', name: 'Apfel' };
const PEAR = { emoji: '🍐', name: 'Birne' };
const BALL = { emoji: '⚽', name: 'Ball' };

/* ------------------------------------------------- the built-in catalog */

test('the catalog has exactly 100 questions and loses nothing on reading', () => {
  assert.equal(questions.length, 100);
  assert.deepEqual(questions, raw.questions);
});

test('every type occurs on both levels, and both levels are well filled', () => {
  for (const type of QUESTION_TYPES) {
    for (const level of [1, 2]) assert.ok(ofType(type).some((q) => q.level === level), `${type}, level ${level}`);
  }
  for (const level of [1, 2]) assert.ok(questions.filter((q) => q.level === level).length >= 40);
});

test('texts are short, unique and speakable', () => {
  for (const q of questions) {
    assert.ok(q.prompt.length <= 60, `${q.id}: ${q.prompt.length} characters`);
    assert.match(q.prompt, /[.!?]$/, q.id);
    assert.doesNotMatch(q.prompt, /\d/, q.id);
    assert.ok(q.id.startsWith(`${q.type}-`), q.id);
    assert.ok(q.fact, `${q.id}: no fact`);
  }
  assert.equal(new Set(questions.map((q) => q.prompt)).size, questions.length);
});

test('the easy numbers stay small', () => {
  for (const q of ofType('number')) assert.ok(q.level === 2 || q.count <= 6, q.id);
  for (const q of ofType('add')) assert.ok(q.level === 2 || q.a + q.b <= 6, q.id);
  for (const q of ofType('clock')) assert.ok(q.level === 2 || q.minute === 0, q.id);
});

test('the prompt of a clock names the time to set', () => {
  const hours = ['', 'eins', 'zwei', 'drei', 'vier', 'fünf', 'sechs', 'sieben', 'acht', 'neun', 'zehn', 'elf', 'zwölf'];
  for (const q of ofType('clock')) {
    const time = q.minute === 0 ? `${hours[q.hour]} Uhr` : `halb ${hours[(q.hour % 12) + 1]}`;
    assert.ok(q.prompt.includes(time), `${q.id}: ${time}`);
  }
});

test('all drawings are used, mazes and tangles differ', () => {
  assert.deepEqual(ofType('differences').map((q) => q.scene).sort(), [...SCENE_IDS].sort());
  assert.equal(new Set([...ofType('jigsaw'), ...ofType('slide')].map((q) => q.picture)).size, PICTURE_IDS.length);
  assert.ok(ofType('dots').every((q) => FIGURE_IDS.includes(q.figure)));
  const seeds = [...ofType('maze'), ...ofType('tangle')].map((q) => q.seed);
  assert.equal(new Set(seeds).size, seeds.length);
});

test('right and wrong statements are mixed', () => {
  assert.equal(new Set(ofType('yesno').map((q) => q.correct)).size, 2);
});

/* ------------------------------------------------------ foreign catalogs */

test('unknown fields are dropped, also inside pictures', () => {
  const { questions: [q] } = normalizeCatalog(catalogOf(variant('yesno', { extra: 1, pic: { ...APPLE, html: '<b>' } })));
  assert.ok(!('extra' in q));
  assert.deepEqual((q as QuestionOf<'yesno'>).pic, APPLE);
});

test('something that is no catalog is refused', () => {
  for (const input of [null, 'x', [], {}, { version: 1, title: 'T' }, { version: 1, title: 'T', questions: [] },
    { version: 1, questions: [variant('dots')] }, { version: 2, title: 'T', questions: [variant('dots')] }]) {
    assert.throws(() => normalizeCatalog(input), Error, JSON.stringify(input));
  }
});

test('the message names the question', () => {
  assert.throws(() => normalizeCatalog(catalogOf(variant('dots', { id: 'dots-x', figure: 'moon' }))), /Frage „dots-x“: figure/);
  assert.throws(() => normalizeCatalog(catalogOf(variant('dots', { id: undefined }))), /Frage Nr\. 1: id/);
  assert.throws(() => normalizeCatalog(catalogOf(variant('dots'), variant('dots'))), /mehrfach/);
  assert.throws(() => normalizeCatalog(catalogOf(null)), /Frage Nr\. 1/);
});

test('every type survives garbage without crashing and reports it', () => {
  for (const type of QUESTION_TYPES) {
    assert.deepEqual(checkQuestion(variant(type)), [], type);
    assert.ok(checkQuestion({ id: 'x', prompt: 'Hallo?', level: 1, type }).length > 0, type);
  }
});

const REFUSED: [string, QuestionType, Loose][] = [
  ['unknown type', 'dots', { type: 'constructor' }],
  ['level out of range', 'dots', { level: 3 }],
  ['level as text', 'dots', { level: '1' }],
  ['empty prompt', 'dots', { prompt: ' ' }],
  ['prompt too long', 'dots', { prompt: 'a'.repeat(81) }],
  ['emoji in the prompt', 'dots', { prompt: 'Wo ist die 🐭?' }],
  ['empty fact', 'dots', { fact: '' }],
  ['id with blanks', 'dots', { id: 'my id' }],
  ['answer missing in options', 'number', { count: 7 }],
  ['double option', 'number', { options: [2, 3, 3] }],
  ['too few options', 'number', { options: [2, 3] }],
  ['digit shown although it should be heard', 'number', { mode: 'hear', count: 3, prompt: 'Wo ist die 3?' }],
  ['wanted number is not spoken', 'number', { mode: 'hear', count: 3, prompt: 'Wo ist die Vier?' }],
  ['sum above ten', 'add', { a: 6, b: 5, options: [9, 10, 11] }],
  ['wrong sum', 'add', { a: 2, b: 1, options: [1, 2, 4] }],
  ['both sides equal', 'compare', { left: 4, right: 4 }],
  ['row without a rule', 'pattern', { row: [APPLE, PEAR, BALL, APPLE] }],
  ['row of one picture', 'pattern', { row: [APPLE, APPLE, APPLE, APPLE], answer: APPLE, wrong: [PEAR, BALL] }],
  ['wrong continuation', 'pattern', { row: [APPLE, PEAR, APPLE, PEAR], answer: PEAR, wrong: [APPLE, BALL] }],
  ['the odd one is among the others', 'oddone', { same: [APPLE, PEAR, BALL], odd: APPLE }],
  ['same name for two pictures', 'oddone', { same: [APPLE, PEAR, BALL], odd: { emoji: '🍏', name: 'apfel' } }],
  ['a wrong rhyme equals the answer', 'rhyme', { answer: APPLE, wrong: [APPLE, PEAR] }],
  ['no noise', 'noise', { noise: '' }],
  ['right and wrong at once', 'findall', { right: [APPLE, PEAR, BALL], wrong: [APPLE] }],
  ['correct is no boolean', 'yesno', { correct: 'false' }],
  ['too few cards', 'memory', { pics: [APPLE, PEAR] }],
  ['wrong first letter', 'letters', { pairs: [{ letter: 'A', pic: PEAR }, { letter: 'B', pic: BALL }, { letter: 'C', pic: APPLE }] }],
  ['same letter twice', 'letters', { pairs: [{ letter: 'A', pic: APPLE }, { letter: 'B', pic: BALL }, { letter: 'B', pic: PEAR }] }],
  ['one shadow twice', 'shadow', { pics: [APPLE, APPLE, BALL] }],
  ['one item in two places', 'sort', { groups: [{ pic: BALL, items: [APPLE, PEAR] }, { pic: { emoji: '🌲', name: 'Wald' }, items: [APPLE, { emoji: '🦊', name: 'Fuchs' }] }] }],
  ['different pictures with size', 'order', { mode: 'size', items: [APPLE, PEAR, BALL] }],
  ['equal pictures with story', 'order', { mode: 'story', items: [APPLE, APPLE, APPLE] }],
  ['unknown picture', 'jigsaw', { picture: 'toString' }],
  ['too many columns', 'jigsaw', { cols: 4 }],
  ['farther than a 2x2 puzzle can be', 'slide', { cols: 2, rows: 2, moves: 7 }],
  ['quarter past', 'clock', { minute: 15 }],
  ['hour 13', 'clock', { hour: 13 }],
  ['too many differences', 'differences', { count: 6 }],
  ['maze too large', 'maze', { cols: 9 }],
  ['seed is no integer', 'maze', { seed: 1.5 }],
  ['answer is no hero', 'tangle', { answer: 3 }],
  ['unknown glyph', 'trace', { glyph: 'Q' }],
  ['two emojis', 'yesno', { pic: { emoji: '🍎🍐', name: 'Obst' } }],
  ['joined emoji', 'yesno', { pic: { emoji: '👨‍🚒', name: 'Feuerwehrmann' } }],
  ['emoji after version 12', 'yesno', { pic: { emoji: '🪟', name: 'Fenster' } }],
  ['text instead of an emoji', 'yesno', { pic: { emoji: '3', name: 'Drei' } }],
  ['missing variation selector', 'yesno', { pic: { emoji: '\u2600', name: 'Sonne' } }],
  ['picture without a name', 'yesno', { pic: { emoji: '🍎' } }],
];

for (const [name, type, change] of REFUSED) {
  test(`refused: ${name}`, () => {
    assert.ok(checkQuestion(variant(type, change)).length > 0);
    assert.throws(() => normalizeCatalog(catalogOf(variant(type, change))), Error);
  });
}

test('emojis up to version 12 are accepted', () => {
  for (const emoji of ['🪁', '🦥', '🧊', '🟢', '❤️', '🪐', '🩰', '⛄']) {
    assert.deepEqual(checkQuestion(variant('yesno', { pic: { emoji, name: 'Bild' } })), [], emoji);
  }
});
