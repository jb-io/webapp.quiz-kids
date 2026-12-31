import assert from 'node:assert/strict';
import test from 'node:test';

import { buildTangle, linePoints } from '../src/core/tangle.ts';

test('every line has its own lane everywhere, crosses another one, the answer changes its lane', () => {
  for (const count of [3, 4]) {
    for (let seed = 1; seed <= 200; seed += 1) {
      const answer = seed % count;
      const { lanes } = buildTangle(count, answer, seed);
      assert.equal(lanes.length, count);
      for (let knot = 0; knot < lanes[0].length; knot += 1) {
        assert.equal(new Set(lanes.map((line) => line[knot])).size, count);
      }
      for (const line of lanes) {
        assert.ok(new Set(line).size > 1);
        line.slice(1).forEach((lane, i) => assert.ok(Math.abs(lane - line[i]) <= 1));
      }
      assert.notEqual(lanes[answer][0], lanes[answer].at(-1));
      assert.deepEqual(buildTangle(count, answer, seed), { lanes });
    }
  }
});

test('the drawn line runs from edge to edge without going back', () => {
  const points = linePoints([0, 1, 1, 2, 1], 3, 500, 300);
  assert.deepEqual([points[0], points.at(-1)], [[0, 50], [500, 150]]);
  points.slice(1).forEach(([x], i) => assert.ok(x > points[i][0]));
});
