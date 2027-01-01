import assert from 'node:assert/strict';
import { test } from 'node:test';

import { createRound, isFinished, nextSticker, questionSeed, skipQuestion, STICKERS } from '../src/core/round.ts';
import type { RoundOptions } from '../src/core/round.ts';
import type { Question } from '../src/core/types.ts';

const TYPES = ['number', 'add', 'maze', 'clock', 'memory', 'sort'] as const;

/** Only id, type and level matter here. */
const question = (type: string, n: number, level: 1 | 2) => ({ id: `${type}-${n}`, type, level, prompt: '?' }) as unknown as Question;
const POOL = TYPES.flatMap((type) => [question(type, 1, 1), question(type, 2, 2), question(type, 3, 1)]);
const options = (patch: Partial<RoundOptions> = {}): RoundOptions => ({
  length: 6, level: 0, typeLevels: {}, disabledTypes: [], disabledIds: [], only: null, solved: {}, seed: 1, ...patch,
});
const lookup = (ids: string[], pool = POOL) => ids.map((id) => pool.find((q) => q.id === id)!);
const SEEDS = Array.from({ length: 50 }, (_, i) => i * 7919);

test('a round is reproducible and varies with the seed', () => {
  assert.deepEqual(createRound(POOL, options()), createRound(POOL, options()));
  assert.ok(new Set(SEEDS.map((seed) => createRound(POOL, options({ seed })).ids.join())).size > 40);
});

test('every type appears at most once while there are enough types', () => {
  for (const seed of SEEDS) {
    const types = lookup(createRound(POOL, options({ seed })).ids).map((q) => q.type);
    assert.equal(new Set(types).size, 6);
  }
});

test('longer rounds spread evenly and never repeat a type or question back to back', () => {
  for (const seed of SEEDS) {
    const { ids } = createRound(POOL, options({ seed, length: 12 }));
    assert.equal(new Set(ids).size, 12);
    const types = lookup(ids).map((q) => q.type);
    for (const type of TYPES) assert.equal(types.filter((t) => t === type).length, 2);
    types.forEach((type, i) => assert.notEqual(type, types[i - 1]));
  }
});

test('lopsided pools are separated whenever that is possible', () => {
  const pool = [1, 2, 3].map((n) => question('add', n, 1)).concat(question('maze', 1, 2), question('clock', 1, 2));
  for (const seed of SEEDS) {
    const types = lookup(createRound(pool, options({ seed, length: 5 })).ids, pool).map((q) => q.type);
    assert.deepEqual([types[0], types[2], types[4]], ['add', 'add', 'add']);
  }
});

test('easy questions come first', () => {
  for (const seed of SEEDS) {
    const levels = lookup(createRound(POOL, options({ seed })).ids).map((q) => q.level);
    assert.deepEqual(levels, [...levels].sort());
  }
});

test('rarely solved questions are preferred', () => {
  const solved = Object.fromEntries(POOL.filter((q) => !q.id.endsWith('-2')).map((q) => [q.id, 1]));
  for (const seed of SEEDS) {
    assert.ok(createRound(POOL, options({ seed, solved })).ids.every((id) => id.endsWith('-2')));
  }
});

test('level, switched off types and questions and a chosen type are respected', () => {
  const { ids } = createRound(POOL, options({ length: 12, level: 1, disabledTypes: ['add'], disabledIds: ['maze-1'] }));
  assert.equal(ids.length, 9);
  assert.ok(lookup(ids).every((q) => q.level === 1 && q.type !== 'add' && q.id !== 'maze-1'));
  const single = createRound(POOL, options({ only: 'clock' }));
  assert.equal(single.only, 'clock');
  assert.deepEqual([...single.ids].sort(), ['clock-1', 'clock-2', 'clock-3']);
  assert.deepEqual(createRound([], options()).ids, []);
});

test('a type with a level of its own ignores the general one', () => {
  const typeLevels = { maze: 2, clock: 3 } as const;
  const { ids } = createRound(POOL, options({ length: 18, level: 1, typeLevels }));
  const of = (type: string) => ids.filter((id) => id.startsWith(type)).sort();
  assert.deepEqual(of('maze'), ['maze-2']);
  assert.deepEqual(of('clock'), ['clock-1', 'clock-2', 'clock-3'], 'all of them are made harder');
  assert.deepEqual(of('add'), ['add-1', 'add-3']);
  // Hard ones come last, whatever the catalog says about them.
  const places = createRound(POOL, options({ typeLevels: { clock: 3 } })).ids.map((id) => id.startsWith('clock'));
  assert.equal(places.indexOf(true), places.length - 1);
});

test('skipping exchanges the question without touching the others', () => {
  const round = { ...createRound(POOL, options({ length: 3 })), position: 1 };
  const next = skipQuestion(round, POOL, options())!;
  assert.equal(next.ids.length, 3);
  assert.equal(next.ids[0], round.ids[0]);
  assert.equal(next.ids[2], round.ids[2]);
  const types = lookup(next.ids).map((q) => q.type);
  assert.equal(new Set(types).size, 3);
});

test('skipping again and again shows every remaining question', () => {
  let round = createRound(POOL, options({ only: 'clock', length: 1 }));
  const seen = new Set<string>();
  for (let i = 0; i < 3; i += 1) {
    seen.add(round.ids[0]);
    round = skipQuestion(round, POOL, options())!;
  }
  assert.equal(seen.size, 3);
});

test('without a spare question the round gets shorter and finally ends', () => {
  const round = createRound(POOL, options({ only: 'clock', length: 3 }));
  const shorter = skipQuestion({ ...round, position: 2 }, POOL, options())!;
  assert.equal(shorter.ids.length, 2);
  assert.ok(isFinished(shorter));
  assert.equal(skipQuestion({ ...round, ids: ['clock-1'] }, POOL, options({ disabledTypes: ['clock'] })), null);
});

test('question seeds differ by question and by round', () => {
  assert.equal(questionSeed(1, 'a'), questionSeed(1, 'a'));
  assert.notEqual(questionSeed(1, 'a'), questionSeed(1, 'b'));
  assert.notEqual(questionSeed(1, 'a'), questionSeed(2, 'a'));
});

test('stickers do not repeat until the album is full', () => {
  assert.ok(STICKERS.length >= 40);
  assert.equal(new Set(STICKERS.map((s) => s.emoji)).size, STICKERS.length);
  const owned: string[] = [];
  STICKERS.forEach((_, i) => owned.push(nextSticker(owned, i).emoji));
  assert.equal(new Set(owned).size, STICKERS.length);
  assert.ok(STICKERS.includes(nextSticker(owned, 5)));
});
