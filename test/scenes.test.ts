import assert from 'node:assert/strict';
import test from 'node:test';

import { MIN_RADIUS, SCENE_HEIGHT, SCENE_WIDTH, drawScene, pickSpots, spotsOf } from '../src/core/scenes.ts';
import { SCENE_IDS } from '../src/core/types.ts';

for (const id of SCENE_IDS) {
  test(`${id}: hit areas are large, inside the picture and apart`, () => {
    const spots = spotsOf(id);
    assert.ok(spots.length >= 5);
    spots.forEach((a, i) => {
      assert.ok(a.r >= MIN_RADIUS, `spot ${i} is too small`);
      assert.ok(a.x - a.r >= 0 && a.x + a.r <= SCENE_WIDTH && a.y - a.r >= 0 && a.y + a.r <= SCENE_HEIGHT, `spot ${i} sticks out`);
      spots.slice(i + 1).forEach((b, k) => {
        assert.ok(Math.hypot(a.x - b.x, a.y - b.y) >= a.r + b.r, `spots ${i} and ${i + 1 + k} overlap`);
      });
    });
  });

  test(`${id}: every difference changes the drawing`, () => {
    const original = drawScene(id, []);
    spotsOf(id).forEach((_, i) => assert.notEqual(drawScene(id, [i]), original));
    assert.doesNotMatch(original, /undefined|NaN/);
  });
}

test('the choice of differences depends on the seed only', () => {
  assert.deepEqual(pickSpots('garden', 4, 9), pickSpots('garden', 4, 9));
  assert.equal(new Set(pickSpots('garden', 5, 1)).size, 5);
  assert.ok(new Set(Array.from({ length: 20 }, (_, seed) => pickSpots('garden', 3, seed).join())).size > 5);
});
