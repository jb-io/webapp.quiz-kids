import assert from 'node:assert/strict';
import test from 'node:test';

import { isSolved, movable, movesLeft, nextMove, push, shuffled } from '../src/core/slide.ts';

const SIZES = [[2, 2], [3, 2], [2, 3], [3, 3]];

test('a shuffled board is never solved and as far away as asked for', () => {
  for (const [cols, rows] of SIZES) {
    for (let moves = 2; moves <= 8; moves += 1) {
      for (let seed = 1; seed <= 20; seed += 1) {
        const board = shuffled(cols, rows, moves, seed);
        assert.ok(!isSolved(board));
        const left = movesLeft(board, cols);
        // 2x2 has no board further away than six; rarely a walk ends one short.
        assert.ok(left <= moves && left >= Math.min(moves - 1, 6), `${cols}x${rows}, ${moves}: ${left}`);
      }
    }
  }
});

test('following the next move solves the board, also after losing the way', () => {
  for (const [cols, rows] of SIZES) {
    let board = shuffled(cols, rows, 6, 3);
    for (let i = 0; i < 25; i += 1) board = push(board, movable(board, cols)[i % 2]);
    let left = movesLeft(board, cols);
    while (!isSolved(board)) {
      const field = nextMove(board, cols);
      assert.ok(field !== null && movable(board, cols).includes(field));
      board = push(board, field);
      left -= 1;
      assert.equal(movesLeft(board, cols), left);
    }
    assert.equal(nextMove(board, cols), null);
  }
});
