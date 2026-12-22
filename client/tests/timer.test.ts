import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { initial, transition, remaining, project } from '../src/app/domain/timer.ts';
import { validClock, validRoutine } from '../src/app/domain/library.ts';
import { parseDuration, totalSeconds } from '../src/app/domain/time.ts';
import { hourLight } from '../src/app/domain/environment.ts';
import type { Catalog, Clock, Command } from '../src/app/domain/models.ts';

const catalog: Catalog = JSON.parse(
  readFileSync(new URL('../generated/catalog.json', import.meta.url), 'utf8'),
);
const pom = catalog.routines[0];
const ready = initial(pom);
function move(clock: Clock, action: Command, now = 0) {
  const result = transition(clock, action, now);
  assert.ok(validClock(result.clock));
  return result;
}
const started = move(ready, 'toggle').clock;
test('generated catalog matches the Mac presets and every media file exists', () => {
  assert.equal(catalog.routines.length, 4);
  assert.ok(catalog.routines.every(validRoutine));
  assert.deepEqual(
    catalog.routines.map((r) => totalSeconds(r.steps) / 60),
    [130, 120, 97, 12],
  );
  const files = ['Rain.m4a', ...catalog.tracks.map((t) => t.file)];
  for (const scene of catalog.scenes)
    for (const period of catalog.periods) files.push(scene.id + '_' + period.light + '.webp');
  for (const file of files)
    assert.ok(existsSync(new URL('../public/media/' + file, import.meta.url)), file);
});
test('pause, persist, restore and skip records only time focused', () => {
  const paused = move(started, 'toggle', 12300).clock;
  const restored = JSON.parse(JSON.stringify(paused));
  assert.equal(remaining(restored, 22000), 1487700);
  const resume = move(restored, 'toggle', 33000).clock;
  const skip = move(resume, 'skip', 36700);
  assert.equal(skip.entry?.active, 16);
  assert.equal(skip.entry?.outcome, 'skipped');
  assert.equal(skip.clock.index, 1);
  assert.equal(skip.clock.status, 'running');
  const back = move(skip.clock, 'skip', 37000).clock;
  assert.equal(back.index, 2);
  assert.equal(back.status, 'ready');
});
test('a late wake ends one step without starting a whole unattended routine', () => {
  const result = move(started, 'tick', 3600_000);
  assert.equal(result.entry?.ended, 1500_000);
  assert.equal(result.clock.index, 1);
  assert.equal(result.clock.status, 'ready');
  assert.equal(move(result.clock, 'tick', 3700_000).entry, undefined);
});
test('deadline and a click racing each other do not skip twice', () => {
  const { entry, clock } = move(started, 'skip', 1500_500);
  assert.equal(entry?.outcome, 'completed');
  assert.equal(clock.deadline, 1800_000);
  assert.equal(move(clock, 'tick', 1500_500).entry, undefined);
});
test('editing an active block preserves elapsed time and the saved preset', () => {
  const changed = move(started, { seconds: 1800 }, 120000).clock;
  assert.equal(changed.deadline, 1800000);
  assert.equal(pom.steps[0].seconds, 1500);
  assert.equal(project(changed, 120000).end, 8100000);
  assert.equal(move(changed, { seconds: 1 }, 120000).clock, changed);
  assert.equal(move(changed, { jump: 4 }, 120000).entry?.outcome, 'stopped');
});
test('repeat, finish, restart and automatic focus', () => {
  const once = { ...pom, steps: pom.steps.slice(0, 1) };
  const done = move(initial(once), 'skip').clock;
  assert.equal(done.status, 'finished');
  assert.equal(move(done, 'toggle').clock.status, 'running');
  const repeat = move(initial({ ...once, repeat: true, autoFocus: true }), 'skip').clock;
  assert.equal(repeat.status, 'running');
  assert.equal(repeat.index, 0);
});
test('lighting changes by local hour', () => {
  assert.deepEqual(
    [0, 5, 6, 15, 16, 19, 20, 23].map((h) => hourLight(catalog.periods, h)),
    ['night', 'night', 'day', 'day', 'evening', 'evening', 'night', 'night'],
  );
});
test('reject invalid, empty and unsafe duration edits', () => {
  assert.deepEqual(
    ['25', '25:30', '01:30:01', '24:00:00', '00:01'].map(parseDuration),
    [1500, 1530, 5401, 86400, 1],
  );
  for (const bad of ['abc', '0', '1:60', '10:5', '24:00:01', '-2', ''])
    assert.equal(parseDuration(bad), null);
  assert.ok(!validRoutine({ ...pom, steps: [] }));
  assert.ok(!validClock({ ...ready, index: 99 }));
});
