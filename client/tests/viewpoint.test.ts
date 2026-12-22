import assert from 'node:assert/strict';
import { test } from 'node:test';

import { INITIAL_VIEW, magnify, turn } from '../src/app/domain/viewpoint.ts';
import { fieldOfView, weatherClip } from '../src/app/domain/window-projection.ts';

test('a complete turn returns to the same view, with bounded tilt and zoom', () => {
  assert.deepEqual(turn(INITIAL_VIEW, 360, 0), INITIAL_VIEW);
  assert.equal(turn(INITIAL_VIEW, -18, 0).yaw, 342);
  assert.equal(turn(INITIAL_VIEW, 0, 120).pitch, 18);
  assert.equal(turn(INITIAL_VIEW, 0, -120).pitch, -18);
  assert.equal(magnify(INITIAL_VIEW, 3).zoom, 2);
  assert.equal(magnify(INITIAL_VIEW, -1).zoom, 1);
});

test('weather stays outside when the camera turns, including on the flat fallback', () => {
  for (const size of [
    { width: 390, height: 844 },
    { width: 1440, height: 900 },
  ]) {
    const turned = turn(INITIAL_VIEW, 180, 0);
    const normal = fieldOfView(INITIAL_VIEW, size);
    assert.equal(fieldOfView(magnify(INITIAL_VIEW, 1), size).horizontal, normal.horizontal / 2);
    assert.equal(weatherClip('lake', turned, size), 'none');
    for (const room of ['loft', 'winter', 'jazz', 'garden']) {
      const straight = weatherClip(room, INITIAL_VIEW, size);
      assert.match(straight, /^polygon/);
      assert.notEqual(straight, weatherClip(room, turn(INITIAL_VIEW, 25, 6), size));
      assert.equal(weatherClip(room, turned, size), 'inset(50%)');
      assert.equal(weatherClip(room, turned, size, 3), 'inset(50%)');
    }
  }
});
