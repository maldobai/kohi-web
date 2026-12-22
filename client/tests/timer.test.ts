import assert from 'node:assert/strict';
import { test } from 'node:test';

import { validClock, validRoutine } from '../src/app/domain/library.ts';
import type { Clock, Command } from '../src/app/domain/models.ts';
import { parseDuration } from '../src/app/domain/time.ts';
import { initial, project, remaining, transition } from '../src/app/domain/timer.ts';
import { catalog } from './catalog.ts';

const classic = catalog.routines[0];
const ready = initial(classic);

function move(clock: Clock, action: Command, now = 0) {
  const result = transition(clock, action, now);
  assert.ok(validClock(result.clock));
  return result;
}

const started = move(ready, 'toggle').clock;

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

test('auto-start honors the three-second late-wake boundary', () => {
  const deadline = 25 * 60 * 1000;
  const onTime = move(started, 'tick', deadline + 2999);
  const late = move(started, 'tick', deadline + 3000);
  assert.equal(onTime.clock.status, 'running');
  assert.equal(late.clock.status, 'ready');
  assert.equal(onTime.entry?.ended, deadline);
  assert.equal(late.entry?.ended, deadline);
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
  assert.equal(classic.steps[0].seconds, 1500);
  assert.equal(project(changed, 120000).end, 8100000);
  assert.equal(move(changed, { seconds: 1 }, 120000).clock, changed);
  assert.equal(move(changed, { jump: 4 }, 120000).entry?.outcome, 'stopped');
});

test('repeat, finish, restart and automatic focus', () => {
  const once = { ...classic, steps: classic.steps.slice(0, 1) };
  const done = move(initial(once), 'skip').clock;
  assert.equal(done.status, 'finished');
  assert.equal(move(done, 'toggle').clock.status, 'running');
  const repeat = move(initial({ ...once, repeat: true, autoFocus: true }), 'skip').clock;
  assert.equal(repeat.status, 'running');
  assert.equal(repeat.index, 0);
});

test('reject invalid, empty and unsafe duration edits', () => {
  assert.deepEqual(
    ['25', '25:30', '01:30:01', '24:00:00', '00:01'].map(parseDuration),
    [1500, 1530, 5401, 86400, 1],
  );
  for (const bad of ['abc', '0', '1:60', '10:5', '24:00:01', '-2', ''])
    assert.equal(parseDuration(bad), null);
  assert.ok(!validRoutine({ ...classic, steps: [] }));
  assert.ok(!validClock({ ...ready, index: 99 }));
});
