import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { test } from 'node:test';

import { hourLight } from '../src/app/domain/environment.ts';
import { validRoutine } from '../src/app/domain/library.ts';
import { totalSeconds } from '../src/app/domain/time.ts';
import { catalog } from './catalog.ts';

test('generated catalog matches the Mac presets and every media file exists', () => {
  assert.equal(catalog.routines.length, 4);
  assert.ok(catalog.routines.every(validRoutine));
  assert.deepEqual(
    catalog.routines.map((r) => totalSeconds(r.steps) / 60),
    [130, 120, 97, 12],
  );
  const files = ['Rain.m4a', 'Fireplace.m4a', ...catalog.tracks.map((t) => t.file)];
  assert.equal(new Set(catalog.tracks.map((track) => track.id)).size, 8);
  assert.equal(new Set(catalog.scenes.map((scene) => scene.id)).size, 8);
  for (const scene of catalog.scenes) {
    for (const light of ['day', 'evening', 'night']) {
      files.push(scene.id + '_' + light + '.webp', scene.id + '_pano_' + light + '.webp');
    }
  }
  for (const file of files) {
    assert.ok(existsSync(new URL('../public/media/' + file, import.meta.url)), file);
  }
});

test('lighting changes by local hour', () => {
  assert.deepEqual(
    [0, 5, 6, 15, 16, 19, 20, 23].map((h) => hourLight(catalog.periods, h)),
    ['night', 'night', 'day', 'day', 'evening', 'evening', 'night', 'night'],
  );
});
