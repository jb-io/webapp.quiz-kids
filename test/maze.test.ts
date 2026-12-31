import assert from 'node:assert/strict';
import test from 'node:test';

import { buildMaze, follow, isOpen, wayBetween } from '../src/core/maze.ts';

const SIZES = [[4, 3], [5, 3], [6, 4], [7, 4], [8, 5]];

test('every maze is perfect: all fields connected, no loops', () => {
  for (const [cols, rows] of SIZES) {
    for (let seed = 1; seed <= 100; seed += 1) {
      const maze = buildMaze(cols, rows, seed);
      const passages = maze.open.reduce((sum, list) => sum + list.length, 0) / 2;
      assert.equal(passages, cols * rows - 1);
      for (let field = 0; field < cols * rows; field += 1) wayBetween(maze, maze.start, field);
    }
  }
});

test('start on the left, goal on the right, the way goes through open fields only', () => {
  for (const [cols, rows] of SIZES) {
    for (let seed = 1; seed <= 100; seed += 1) {
      const maze = buildMaze(cols, rows, seed);
      assert.equal(maze.start % cols, 0);
      assert.equal(maze.goal % cols, cols - 1);
      const way = wayBetween(maze, maze.start, maze.goal);
      assert.ok(way.length >= cols);
      for (let i = 1; i < way.length; i += 1) assert.ok(isOpen(maze, way[i - 1], way[i]));
    }
  }
});

test('the same seed builds the same maze', () => {
  assert.deepEqual(buildMaze(6, 4, 7), buildMaze(6, 4, 7));
  assert.notDeepEqual(buildMaze(6, 4, 7), buildMaze(6, 4, 8));
});

test('the hero follows a finger along the way but never through a wall', () => {
  for (let seed = 1; seed <= 100; seed += 1) {
    const maze = buildMaze(6, 4, seed);
    const middle = (field: number) => ({ x: (field % 6) + 0.5, y: Math.floor(field / 6) + 0.5 });
    let at = maze.start;
    for (const field of wayBetween(maze, maze.start, maze.goal)) {
      at = follow(maze, at, middle(field));
      assert.equal(at, field);
    }
    for (let field = 0; field < 24; field += 1) {
      for (const next of [field + 1, field + 6]) {
        const beside = next === field + 1 ? field % 6 < 5 : next < 24;
        if (beside && !isOpen(maze, field, next)) assert.notEqual(follow(maze, field, middle(next)), next);
      }
    }
    assert.equal(follow(maze, maze.start, { x: 5.5, y: 2 }), maze.start, 'a far away finger is ignored');
  }
});
