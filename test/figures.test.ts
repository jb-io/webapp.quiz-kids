import assert from 'node:assert/strict';
import test from 'node:test';

import { DOT_RADIUS, FIGURES, FIGURE_HEIGHT, FIGURE_WIDTH } from '../src/core/figures.ts';
import { distance } from '../src/core/path.ts';
import { FIGURE_IDS } from '../src/core/types.ts';

for (const id of FIGURE_IDS) {
  test(`${id}: 5 to 10 dots, inside the picture, none covers another`, () => {
    const { dots, closing, drawing, background } = FIGURES[id];
    assert.ok(dots.length >= 5 && dots.length <= 10);
    assert.ok(closing.every((i) => dots[i]));
    assert.doesNotMatch(drawing + background, /undefined|NaN/);
    dots.forEach((a, i) => {
      const edge = DOT_RADIUS + 3;
      assert.ok(a[0] >= edge && a[0] <= FIGURE_WIDTH - edge && a[1] >= edge && a[1] <= FIGURE_HEIGHT - edge, `dot ${i + 1} is cut off`);
      dots.slice(i + 1).forEach((b, k) => assert.ok(distance(a, b) >= 2 * DOT_RADIUS + 6, `dots ${i + 1} and ${i + k + 2} are too close`));
    });
  });
}
