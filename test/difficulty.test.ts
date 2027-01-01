import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

import { normalizeCatalog } from '../src/core/catalog.ts';
import { levelNote, maxLevel, raise } from '../src/core/difficulty.ts';
import { QUESTION_TYPES } from '../src/core/labels.ts';
import { buildMaze, wayBetween } from '../src/core/maze.ts';
import { movesLeft, shuffled } from '../src/core/slide.ts';
import { promptText, spokenTexts } from '../src/core/spoken.ts';
import { buildTangle } from '../src/core/tangle.ts';
import type { QuestionOf, QuestionType } from '../src/core/types.ts';

const catalog = normalizeCatalog(JSON.parse(readFileSync(new URL('../src/catalog/katalog.json', import.meta.url), 'utf8')));
const SEEDS = Array.from({ length: 60 }, (_, i) => i * 7919);

/** Every question of a type on one level, with many seeds. */
function raised<T extends QuestionType>(type: T, level: 3 | 4): { question: QuestionOf<T>; seed: number }[] {
  const own = catalog.questions.filter((q) => q.type === type);
  return own.flatMap((q) => SEEDS.map((seed) => ({ question: raise(q, level, seed) as QuestionOf<T>, seed })));
}

test('puzzles, mazes, pairs and counting go beyond the catalog, and the parents learn how', () => {
  for (const type of ['slide', 'maze', 'memory', 'number', 'add', 'compare', 'jigsaw', 'tangle'] as const) assert.equal(maxLevel(type), 4, type);
  for (const type of QUESTION_TYPES) assert.equal(levelNote(type) !== '', maxLevel(type) === 4, type);
});

test('without a level, on the levels of the catalog and for other types nothing changes', () => {
  for (const question of catalog.questions) {
    for (const level of [undefined, 1, 2] as const) assert.equal(raise(question, level, 5), question);
    if (maxLevel(question.type) === 2) assert.equal(raise(question, 4, 5), question);
  }
});

test('the same seed gives the same question, the original stays as it is', () => {
  const before = structuredClone(catalog.questions);
  for (const question of catalog.questions) {
    const harder = raise(question, 4, 5);
    assert.deepEqual(raise(question, 4, 5), harder);
    assert.deepEqual([harder.id, harder.type], [question.id, question.type]);
  }
  assert.deepEqual(catalog.questions, before);
});

test('everything that is said is known in advance', () => {
  const known = new Set(spokenTexts(catalog));
  for (const type of QUESTION_TYPES) {
    for (const level of [3, 4] as const) {
      for (const { question } of raised(type, level)) {
        const names = question.type === 'memory' ? question.pics.map((pic) => pic.name) : [];
        for (const text of [promptText(question), question.fact ?? '', ...names]) assert.ok(text === '' || known.has(text), text);
      }
    }
  }
});

test('numbers and sums: right answer among four different ones, up to 15 and up to 20', () => {
  for (const [level, min, max] of [[3, 11, 15], [4, 16, 20]] as const) {
    const all = [
      ...raised('number', level).map(({ question: q }) => ({ right: q.count, options: q.options })),
      ...raised('add', level).map(({ question: q }) => {
        assert.ok([q.a, q.b].every((n) => n >= 3 && n <= 10));
        return { right: q.a + q.b, options: q.options };
      }),
    ];
    assert.deepEqual([...new Set(all.map((q) => q.right))].sort(), Array.from({ length: max - min + 1 }, (_, i) => min + i));
    for (const { right, options } of all) {
      assert.ok(options.includes(right) && new Set(options).size === 4);
      assert.ok(options.every((n) => n >= 8 && n <= 20), String(options));
    }
    // The place in the row gives nothing away.
    assert.equal(new Set(all.map((q) => q.options.indexOf(q.right))).size, 4);
  }
});

test('comparing: only one more, on either side', () => {
  for (const [level, max] of [[3, 10], [4, 15]] as const) {
    const all = raised('compare', level).map(({ question }) => question);
    for (const q of all) assert.equal(Math.abs(q.left - q.right), 1);
    assert.equal(Math.max(...all.flatMap((q) => [q.left, q.right])), max);
    assert.equal(new Set(all.map((q) => q.left > q.right)).size, 2);
  }
});

test('pairs: more cards, no two pictures alike', () => {
  for (const [level, pairs] of [[3, 8], [4, 10]] as const) {
    for (const { question: { pics } } of raised('memory', level)) {
      assert.equal(pics.length, pairs);
      assert.equal(new Set(pics.map((pic) => pic.emoji.replaceAll('\uFE0F', ''))).size, pairs);
      assert.equal(new Set(pics.map((pic) => pic.name)).size, pairs);
    }
  }
});

test('sliding puzzles start as far away as announced', () => {
  for (const [level, moves] of [[3, 10], [4, 16]] as const) {
    for (const { question: q, seed } of raised('slide', level)) {
      assert.deepEqual([q.cols, q.rows, q.moves], [3, 3, moves]);
      assert.equal(movesLeft(shuffled(q.cols, q.rows, q.moves, seed), q.cols), moves);
    }
  }
});

test('mazes: larger, longer ways, a new one every time', () => {
  const ways = ([3, 4] as const).map((level) => {
    const all = raised('maze', level).map(({ question: q }) => q);
    assert.ok(new Set(all.map((q) => q.seed)).size >= SEEDS.length);
    const lengths = all.map(({ cols, rows, seed }) => {
      const maze = buildMaze(cols, rows, seed);
      return wayBetween(maze, maze.start, maze.goal).length;
    });
    return lengths.reduce((sum, n) => sum + n, 0) / lengths.length;
  });
  const longest = Math.max(...catalog.questions.filter((q) => q.type === 'maze').map(({ cols, rows, seed }) => {
    const maze = buildMaze(cols, rows, seed);
    return wayBetween(maze, maze.start, maze.goal).length;
  }));
  assert.ok(ways[0] > longest && ways[1] > ways[0] * 1.3, `${longest}, ${ways}`);
});

test('tangles cross more often and keep their answer', () => {
  for (const [level, knots] of [[3, 6], [4, 9]] as const) {
    for (const { question: q } of raised('tangle', level)) {
      const { lanes } = buildTangle(q.heroes.length, q.answer, q.seed, q.knots);
      assert.ok(lanes.every((line) => line.length === knots));
      assert.equal(q.answer, (catalog.questions.find(({ id }) => id === q.id) as typeof q).answer);
    }
  }
});
