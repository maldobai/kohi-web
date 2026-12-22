import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';

import { openWorkspace, capture, closePanel, saved, expectStatus } from './browser/workspace.mjs';

test('the deployed catalog matches the C# export and the layout fits desktop and mobile', async (t) => {
  const page = await openWorkspace(t);
  const endpoint = new URL('api/catalog.json', page.url());
  const response = await page.request.get(endpoint.href);
  const generated = await readFile('generated/catalog.json', 'utf8');
  assert.deepEqual(await response.json(), JSON.parse(generated));

  assert.equal(await page.locator('.digits').innerText(), '25:00');
  await capture(page, 'desktop');
  await page.getByTitle('Environment and lighting').click();
  await page.getByRole('dialog').waitFor();
  await capture(page, 'picker');
  await page.getByRole('button', { name: 'Evening' }).click();
  await closePanel(page);
  await capture(page, 'sunset');

  const viewports = [
    [1440, 900],
    [1024, 768],
    [768, 768],
    [390, 844],
    [360, 740],
    [320, 600],
  ];
  for (const [width, height] of viewports) {
    await page.setViewportSize({ width, height });
    const fits = await page.evaluate(() => {
      const shelf = document.querySelector('.shelf').getBoundingClientRect();
      return document.body.scrollWidth <= innerWidth + 1 && shelf.bottom <= innerHeight + 1;
    });
    assert.ok(fits, 'Viewport overflow at ' + width + '×' + height);
    if (width === 390 || width === 320) await capture(page, 'mobile-' + width);
  }
});

test('paused time and task survive reload, skipping and jumping update the log and schedule', async (t) => {
  const page = await openWorkspace(t, { mobile: true });
  await page.getByTitle('Edit task').click();
  await page.getByLabel('Task', { exact: true }).fill('Test task');
  await page.getByRole('button', { name: 'Save task' }).click();
  await page.locator('.primary').click();
  await page.waitForFunction(() => document.querySelector('.digits').innerText.trim() !== '25:00');
  await page.locator('.primary').click();
  await expectStatus(page, 'Resume');
  const paused = await page.locator('.digits').innerText();
  assert.notEqual(paused, '25:00');

  await page.reload();
  await expectStatus(page, 'Resume');
  assert.equal(await page.locator('.digits').innerText(), paused);
  assert.equal(await page.locator('.task').innerText(), 'Test task');
  await page.getByTitle('Skip focus').click();
  await expectStatus(page, 'Pause');
  await page.getByTitle('Skip break').click();
  await expectStatus(page, 'Start focus');

  await page.getByTitle('Show schedule').click();
  await page.locator('dialog .active-step').waitFor();
  await capture(page, 'schedule');
  await page.locator('dialog .item').nth(4).click();
  const { clock, history } = await saved(page);
  assert.equal(clock.index, 4);
  assert.deepEqual(
    history.map((entry) => entry.outcome),
    ['skipped', 'skipped'],
  );
  await page.getByTitle('Today’s focus history').click();
  await page.getByText('Session log').waitFor();
  await closePanel(page);
});

test('a short custom routine starts a break, loads audio, and updates a second tab once', async (t) => {
  const page = await openWorkspace(t, { mobile: true });
  // Exercise an on-time deadline regardless of how long screenshots or CI take.
  // The late-wake policy is covered separately by the timer tests.
  const start = Date.parse('2026-12-01T23:00:00Z');
  await page.clock.setFixedTime(start);
  const requests = [];
  page.on('request', (request) => requests.push(request.url()));
  await page.getByTitle('Choose routine').click();
  await page.getByRole('button', { name: 'New routine' }).click();
  await page.getByLabel('Routine name').fill('My routine');
  await page.getByLabel('Step 1 duration').fill('00:02');
  await page.getByRole('button', { name: '+ Focus', exact: true }).click();
  await page.getByLabel('Step 3 duration').waitFor();
  await capture(page, 'edit');
  await page.getByRole('button', { name: 'Save and use' }).click();
  assert.equal((await saved(page)).clock.routine.name, 'My routine');

  await page.getByTitle('Environment and lighting').click();
  await page.getByRole('button', { name: 'Jazz café' }).click();
  await page.getByRole('button', { name: 'Night + lo-fi' }).click();
  await page.getByTitle('Toggle rain').click();
  await page.locator('.primary').click();
  await capture(page, 'cafe');
  await page.clock.setFixedTime(start + 2000);
  await page.getByTitle('Skip break').waitFor();
  const state = await saved(page);
  assert.equal(state.clock.index, 1);
  assert.equal(state.clock.status, 'running');
  assert.equal(state.clock.deadline, start + 2000 + 300000);
  assert.equal(state.history[0].outcome, 'completed');
  for (const name of ['Rain.m4a', 'WindowSeat.m4a']) {
    assert.ok(
      requests.some((url) => url.endsWith(name)),
      name,
    );
  }

  const other = await page.context().newPage();
  const response = await other.goto(page.url());
  assert.equal(response.status(), 200);
  await other.locator('.primary').waitFor({ timeout: 30_000 });
  assert.equal((await saved(other)).clock.deadline, state.clock.deadline);
  assert.equal(await other.locator('.primary').innerText(), 'Pause');
  await page.getByTitle('Skip break').click();
  await expectStatus(other, 'Start focus');
  const { history } = await saved(page);
  assert.deepEqual(
    history.map((entry) => entry.outcome),
    ['skipped', 'completed'],
  );
  assert.deepEqual((await saved(other)).history, history);
});

test('music links stay local, theme and environment survive a reload', async (t) => {
  const page = await openWorkspace(t, { mobile: true });
  await page.getByTitle('Environment and lighting').click();
  await page.getByRole('button', { name: 'Jazz café' }).click();
  await closePanel(page);
  await page.getByTitle('Study music').click();
  await page.getByLabel('YouTube link').fill('https://youtu.be/M7lc1UVf-VE?t=3&tracking=discard');
  await page.getByRole('button', { name: 'Save link' }).click();
  await page.getByRole('button', { name: 'Saved', exact: true }).waitFor();
  assert.equal(
    await page.locator('dialog a').getAttribute('href'),
    'https://www.youtube.com/watch?v=M7lc1UVf-VE&t=3',
  );
  await closePanel(page);

  await page.getByTitle('Settings').click();
  await page.getByRole('button', { name: 'Sky' }).click();
  await page.getByRole('button', { name: 'Done' }).click();
  await page.reload();
  await page.waitForSelector('main[data-theme=Sky]');
  assert.equal((await saved(page)).settings.scene, 'jazz');
});

test('an unreadable saved library cannot be overwritten by a timer action', async (t) => {
  const page = await openWorkspace(t);
  await page.evaluate(() => localStorage.setItem('kohi.web.v1', 'broken snapshot'));
  await page.reload();
  await page.getByRole('alert').waitFor();
  await page.locator('.primary').click();
  await expectStatus(page, 'Pause');
  assert.equal(await page.evaluate(() => localStorage.getItem('kohi.web.v1')), 'broken snapshot');
});
