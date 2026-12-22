import assert from 'node:assert/strict';
import { test } from 'node:test';

import {
  adjustedDuration,
  initial,
  project,
  remaining,
  transition,
} from '../src/app/domain/timer.ts';
import { catalog } from './catalog.ts';

const deepWork = catalog.routines.find((routine) => routine.id === 'deep')!;
const minute = 60_000;
const start = transition(initial(deepWork), 'toggle', 0).clock;
const after18 = 18 * minute;

test('adjust the remaining 32 minutes of a 50-minute block without rewriting the preset', () => {
  assert.equal(remaining(start, after18), 32 * minute);
  const originalEnd = project(start, after18).end;
  const added = transition(start, { adjustMinutes: 5 }, after18);
  assert.equal(added.entry, undefined);
  assert.equal(remaining(added.clock, after18), 37 * minute);
  assert.equal(added.clock.deadline, 55 * minute);
  assert.equal(project(added.clock, after18).end, originalEnd + 5 * minute);
  const reduced = transition(added.clock, { adjustMinutes: -10 }, after18);
  assert.equal(remaining(reduced.clock, after18), 27 * minute);
  assert.equal(transition(reduced.clock, 'skip', after18).entry?.active, 18 * 60);
  assert.equal(deepWork.steps[0].seconds, 50 * 60);
});

test('adjust a paused step and keep sub-second precision across reload and resume', () => {
  const paused = transition(start, 'toggle', after18 + 345).clock;
  const adjusted = transition(paused, { adjustMinutes: -1 }, after18 + minute).clock;
  assert.equal(adjusted.status, 'paused');
  assert.equal(adjusted.deadline, null);
  const recovered = JSON.parse(JSON.stringify(adjusted));
  const resume = transition(recovered, 'toggle', 40 * minute).clock;
  assert.equal(remaining(resume, 40 * minute), 31 * minute - 345);
});

test('reject invalid adjustments without accidentally completing or skipping a step', () => {
  for (const adjustment of [0, -32, -40, 1391, 0.5, NaN, Infinity]) {
    assert.equal(adjustedDuration(start, adjustment, after18), null);
    assert.equal(transition(start, { adjustMinutes: adjustment }, after18).clock, start);
  }
  assert.equal(adjustedDuration(start, 1390, after18), 86400);
  const due = transition(start, { adjustMinutes: 5 }, 50 * minute);
  assert.equal(due.entry?.outcome, 'completed');
  assert.equal(remaining(due.clock, 50 * minute), 10 * minute);
  const longerBreak = transition(due.clock, { adjustMinutes: 1 }, 51 * minute).clock;
  assert.equal(remaining(longerBreak, 51 * minute), 10 * minute);
});
