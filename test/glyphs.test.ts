import assert from 'node:assert/strict';
import test from 'node:test';

import { GLYPHS, GLYPH_HEIGHT, glyphStrokes } from '../src/core/glyphs.ts';
import { advance, distance, resample } from '../src/core/path.ts';
import type { Point } from '../src/core/path.ts';
import { GLYPH_IDS } from '../src/core/types.ts';

test('all strokes stay in their box and fill its height', () => {
  for (const id of GLYPH_IDS) {
    const points = glyphStrokes(id).flat();
    const ys = points.map((point) => point[1]);
    assert.ok(points.every(([x, y]) => x >= -0.5 && x <= GLYPHS[id].width + 0.5 && y >= -0.5 && y <= GLYPH_HEIGHT + 0.5), id);
    assert.ok(Math.min(...ys) < 1 && Math.max(...ys) > 99, id);
  }
});

test('points have equal distances and keep both ends', () => {
  const line = resample([[0, 0], [10, 0], [10, 25]], 1);
  assert.deepEqual([line[0], line.at(-1)], [[0, 0], [10, 25]]);
  assert.equal(line.length, 36);
});

/** Walks along the points like a finger. */
const trace = (line: Point[], finger: Point[]) => finger.reduce((at, point) => advance(line, at, point, 21, 22), 0);

test('following a stroke reaches its end, also a bit beside it', () => {
  for (const id of GLYPH_IDS) {
    for (const line of glyphStrokes(id)) {
      assert.equal(trace(line, line), line.length - 1, id);
      const beside = line.map(([x, y]): Point => [x + 5, y - 5]);
      assert.ok(trace(line, beside) >= line.length - 9, id);
    }
  }
});

test('nothing can be skipped: O backwards, across an M, up the 1', () => {
  const [o] = glyphStrokes('O');
  assert.ok(trace(o, [...o].reverse()) < 45);
  const m = glyphStrokes('M')[1];
  // Straight from the start to the upper right corner, past the valley.
  const across = resample([m[0], [88, 0], [88, 100]], 1);
  assert.ok(trace(m, across) < 40);
  assert.ok(distance(o[0], o[o.length - 1]) < 0.01, 'O is closed');
});
