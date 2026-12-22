import assert from 'node:assert/strict';
import { test } from 'node:test';

import { summarizeDay, summarizeWeek } from '../src/app/domain/history.ts';
import type { HistoryItem } from '../src/app/domain/models.ts';

const midnight = new Date(2026, 2, 8).getTime();
const focus: HistoryItem = {
  name: 'Focus',
  kind: 'focus',
  routine: 'Classic',
  task: '',
  outcome: 'completed',
  active: 1500,
  ended: midnight,
};

test('partial focus counts toward the goal but only finished focus blocks count as completed', () => {
  const entries: HistoryItem[] = [
    focus,
    { ...focus, kind: 'break', active: 300 },
    { ...focus, outcome: 'skipped', active: 200 },
    { ...focus, outcome: 'stopped', active: 100 },
    { ...focus, ended: midnight - 1 },
  ];
  assert.deepEqual(summarizeDay(entries, midnight, 60), { seconds: 1800, completed: 1, goal: 50 });
});

test('the last seven local days include empty days and cap the progress bar at 100%', () => {
  const yesterday = new Date(2026, 2, 7, 23, 59, 59).getTime();
  const entries = [focus, { ...focus, ended: yesterday, active: 600 }];
  const week = summarizeWeek(entries, midnight, 20);
  assert.deepEqual(
    week.map((day) => day.seconds),
    [0, 0, 0, 0, 0, 600, 1500],
  );
  assert.equal(week[5].percent, 50);
  assert.equal(week[6].percent, 100);
});
