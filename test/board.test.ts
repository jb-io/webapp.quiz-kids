import assert from 'node:assert/strict';
import { test } from 'node:test';

import { countWord, coverMemory, dealMemory, fitGrid, jitter, seedFor, sizeShare, turnMemory } from '../src/core/board.ts';
import type { MemoryState } from '../src/core/board.ts';
import { createRng } from '../src/core/random.ts';

const PICS = [{ emoji: '🍎', name: 'Apfel' }, { emoji: '🐶', name: 'Hund' }, { emoji: '🚗', name: 'Auto' }];

test('seedFor: stable per question, different between questions', () => {
  assert.equal(seedFor(42, 'zahl-1'), seedFor(42, 'zahl-1'));
  assert.notEqual(seedFor(42, 'zahl-1'), seedFor(42, 'zahl-2'));
  assert.notEqual(seedFor(42, 'zahl-1'), seedFor(43, 'zahl-1'));
});

test('fitGrid: everything fits into the area for every count and stage', () => {
  for (const [width, height] of [[1240, 560], [1140, 500], [760, 900], [400, 260]]) {
    for (let count = 1; count <= 12; count += 1) {
      const { cols, rows, size } = fitGrid({ count, width, height, gap: 12, max: 300 });
      assert.ok(cols * rows >= count);
      assert.ok(cols * size + (cols - 1) * 12 <= width && rows * size + (rows - 1) * 12 <= height);
      assert.ok(size >= 72, `${count} in ${width}x${height}: ${size}`);
    }
  }
});

test('fitGrid: prefers a single row and respects the column limits', () => {
  assert.deepEqual(fitGrid({ count: 4, width: 1240, height: 200, gap: 20, max: 200 }), { cols: 4, rows: 1, size: 200 });
  assert.equal(fitGrid({ count: 7, width: 1240, height: 330, gap: 10, max: 200, minCols: 5, maxCols: 5 }).cols, 5);
  assert.equal(fitGrid({ count: 5, width: 300, height: 900, gap: 10, max: 200, minCols: 5 }).cols, 5);
});

test('fitGrid: rows of similar length, nothing alone in the last row', () => {
  assert.equal(fitGrid({ count: 4, width: 740, height: 440, gap: 12, max: 230 }).cols, 2);
  assert.equal(fitGrid({ count: 12, width: 1200, height: 210, gap: 12, max: 230 }).cols, 6);
  assert.equal(fitGrid({ count: 5, width: 740, height: 360, gap: 12, max: 230 }).cols, 3);
});

test('sizeShare: grows in clear steps up to the full size', () => {
  for (const count of [3, 4, 5]) {
    const shares = Array.from({ length: count }, (_, i) => sizeShare(i, count));
    assert.equal(shares.at(-1), 1);
    for (let i = 1; i < count; i += 1) assert.ok(shares[i] - shares[i - 1] >= 0.15);
  }
});

test('jitter: stays within its reach', () => {
  for (const { x, y } of jitter(50, createRng(7), 0.08)) assert.ok(Math.abs(x) <= 0.08 && Math.abs(y) <= 0.08);
});

test('countWord: written out up to twenty', () => {
  assert.equal(countWord(1), 'eins');
  assert.equal(countWord(10), 'zehn');
  assert.equal(countWord(12), 'zwölf');
  assert.equal(countWord(20), 'zwanzig');
  assert.equal(countWord(21), '21');
});

test('memory: every picture twice, same seed same cards', () => {
  const cards = dealMemory(PICS, createRng(1));
  assert.deepEqual(cards, dealMemory(PICS, createRng(1)));
  for (const pair of [0, 1, 2]) assert.equal(cards.filter((c) => c.pair === pair).length, 2);
});

test('memory: miss locks the table until the cards are covered', () => {
  const cards = [0, 1, 0, 1].map((pair) => ({ pair, pic: PICS[pair] }));
  let state: MemoryState = { open: [], found: [] };
  const turn = (index: number) => { const r = turnMemory(cards, state, index); state = r.state; return r.result; };

  assert.equal(turn(0), 'opened');
  assert.equal(turn(0), 'ignored', 'same card twice');
  assert.equal(turn(1), 'miss');
  assert.equal(turn(2), 'ignored', 'third card');
  state = coverMemory(state);
  assert.deepEqual(state.open, []);
  assert.equal(turn(2), 'opened');
  assert.equal(coverMemory(state), state, 'a single open card stays open');
  assert.equal(turn(0), 'pair');
  assert.equal(turn(0), 'ignored', 'found card');
  assert.equal(turn(3), 'opened');
  assert.equal(turn(1), 'complete');
});
