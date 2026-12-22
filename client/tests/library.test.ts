import assert from 'node:assert/strict';
import { test } from 'node:test';

import { decode, defaults } from '../src/app/domain/library.ts';
import { transition } from '../src/app/domain/timer.ts';
import { buildRoutine, createDraft, newStep } from '../src/app/features/routines/routine-draft.ts';

import { catalog } from './catalog.ts';

test('a pre-winter snapshot restores without resetting the session, history or rain', () => {
  const saved = defaults(catalog);
  saved.settings.scene = 'garden';
  saved.settings.rain = true;
  saved.clock = transition(saved.clock, 'toggle', 100).clock;
  const { entry, clock } = transition(saved.clock, 'skip', 25000);
  saved.history = [entry!];
  saved.clock = clock;
  const oldSettings: Partial<typeof saved.settings> = { ...saved.settings };
  delete oldSettings.snow;
  delete oldSettings.fire;
  delete oldSettings.fireVolume;
  delete oldSettings.brightness;
  delete oldSettings.autoAdvance;
  const migrated = decode(JSON.stringify({ ...saved, settings: oldSettings }), catalog);
  assert.deepEqual(migrated, saved);
});

test('restoring a running v1 session keeps the original deadline and selected music', () => {
  const saved = defaults(catalog);
  saved.clock = transition(saved.clock, 'toggle', 1000).clock;
  saved.settings.music = 'lofi';
  saved.clock.task = 'Read a chapter';
  const restored = decode(JSON.stringify(saved), catalog);
  assert.deepEqual(restored, saved);
  assert.equal(restored.clock.deadline, 1501000);
});

test('invalid saved clocks, settings, routines and history fail before applying any data', () => {
  const saved = defaults(catalog);
  const invalidSections = [
    { clock: { ...saved.clock, status: 'running', deadline: null } },
    { clock: { ...saved.clock, leftMs: -1 } },
    { settings: { ...saved.settings, volume: 2 } },
    { settings: { ...saved.settings, scene: 'unknown' } },
    { history: [{ kind: 'focus', outcome: 'completed', active: -60 }] },
    { custom: [{ ...saved.clock.routine, steps: [] }] },
  ];
  for (const section of invalidSections) {
    assert.throws(() => decode(JSON.stringify({ ...saved, ...section }), catalog));
  }
});

test('reordering a preset copy moves durations with their steps without changing the preset', () => {
  const original = catalog.routines[0];
  const draft = createDraft(original, true);
  draft.steps[0].duration = '30:45';
  draft.steps.reverse();
  const result = buildRoutine(draft);
  assert.ok(result);
  assert.notEqual(result.id, original.id);
  assert.equal(result.steps.at(-1)?.seconds, 1845);
  assert.equal(result.steps[0].name, 'Long break');
  assert.equal(original.steps[0].seconds, 1500);
});

test('editing a custom routine retains its identity and rejects incomplete drafts', () => {
  const draft = createDraft(catalog.routines[3]);
  assert.equal(buildRoutine(draft)?.id, catalog.routines[3].id);
  draft.steps[0].duration = '12:';
  assert.equal(buildRoutine(draft), null);
  draft.steps = [newStep('break')];
  assert.equal(buildRoutine(draft), null);
  draft.steps = Array.from({ length: 64 }, () => newStep('focus'));
  assert.equal(buildRoutine(draft)?.steps.length, 64);
  draft.steps.push(newStep('break'));
  assert.equal(buildRoutine(draft), null);
});
