import assert from 'node:assert/strict';
import { test } from 'node:test';

import { openWorkspace, closePanel, expectStatus, saved } from './browser/workspace.mjs';

const button = (page, name) => page.getByRole('button', { name, exact: true });
const start = Date.parse('2026-12-20T03:00:00Z');
const minute = 60_000;

test('adjust only the remaining time in a 50-minute step, including after a pause and reload', async (t) => {
  const page = await openWorkspace(t);
  await page.clock.setFixedTime(start);
  await page.getByTitle('Choose routine').click();
  await page.getByText('Deep work', { exact: true }).click();
  await page.locator('.primary').click();
  await expectStatus(page, 'Pause');
  await page.clock.setFixedTime(start + 18 * minute);
  await page.getByText('32:00', { exact: true }).waitFor();
  await button(page, 'Add 5 minutes').click();
  await page.getByText('37:00', { exact: true }).waitFor();
  assert.equal((await saved(page)).clock.deadline, start + 55 * minute);
  await page.locator('.primary').click();
  await expectStatus(page, 'Resume');
  await page.getByTitle('Change step duration').click();
  await page.getByRole('dialog').getByRole('button', { name: 'Subtract 10 minutes' }).click();
  await closePanel(page);
  await page.reload();
  await expectStatus(page, 'Resume');
  await page.getByText('27:00', { exact: true }).waitFor();
  await page.getByTitle('Skip focus').click();
  const snapshot = await saved(page);
  assert.equal(snapshot.history.length, 1);
  assert.equal(snapshot.history[0].active, 18 * 60);
});

test('winter controls, glass, volume and weather preferences are independent', async (t) => {
  const page = await openWorkspace(t, { mobile: true });
  await page.getByTitle('Environment and lighting').click();
  await button(page, 'Christmas night').click();
  await page.locator('.snow').waitFor();
  assert.equal((await saved(page)).settings.music, 'timber');
  await page.getByTitle('Toggle rain').click();
  await page.locator('.rain').waitFor();
  await page.getByTitle('Environment and lighting').click();
  await page.getByLabel('Scene brightness').press('Home');
  await page.getByLabel('Fireplace volume').press('End');
  await closePanel(page);
  await page.reload();
  await expectStatus(page, 'Start focus');
  const { settings } = await saved(page);
  assert.equal(settings.rain, true);
  assert.equal(settings.snow, false);
  assert.equal(settings.fire, true);
  assert.equal(settings.fireVolume, 1);
  assert.equal(settings.brightness, 0.35);
  assert.equal(settings.scene, 'winter');
  assert.equal(settings.lighting, 'night');
  await page.getByTitle('Study music').click();
  await page.getByTitle('Next track').click();
  assert.equal((await saved(page)).settings.music, 'terminal');
  await page.getByTitle('Previous track').click();
  await page.getByTitle('Toggle continuous play').click();
  assert.equal((await saved(page)).settings.autoAdvance, true);
  await button(page, 'Artist picks').click();
  const title = page.getByText('Everybody Loves Somebody');
  await title.waitFor();
  assert.ok((await title.boundingBox()).height >= 14);
  assert.equal(await page.locator('iframe').count(), 0);
  const destination = await page.getByTitle('Open Coding playlist on YouTube').getAttribute('href');
  assert.match(destination, /v=FEm4U3Uq8U4&list=PLF9IyuDzfXyw11a13RP0hNulvP5nh-LYc&index=2$/);
  await closePanel(page);
  for (const width of [320, 390, 768]) {
    await page.setViewportSize({ width, height: 780 });
    assert.ok(await page.evaluate(() => document.body.scrollWidth <= innerWidth + 1));
  }
});

test('move the timer apart from the camera, look around, zoom, hide and return to the running block', async (t) => {
  const page = await openWorkspace(t);
  await page.getByTitle('Environment and lighting').click();
  await button(page, 'Christmas night').click();
  await page.locator('.primary').click();
  await expectStatus(page, 'Pause');
  const deadline = (await saved(page)).clock.deadline;
  const grip = page.locator('.move-grip');
  const origin = await grip.boundingBox();
  await page.mouse.move(origin.x + 10, origin.y + 10);
  await page.mouse.down();
  await page.mouse.move(origin.x + 155, origin.y + 10, { steps: 4 });
  await page.mouse.up();
  assert.ok((await grip.boundingBox()).x > origin.x + 90);
  await grip.press('Home');
  assert.ok(Math.abs((await grip.boundingBox()).x - origin.x) < 2);
  await page.getByTitle('Look around in 360°').click();
  await page.locator('canvas.ready,.strip').waitFor();
  await page.getByTitle('Zoom in').click();
  const zoomOut = page.locator('button[title="Zoom out"]');
  await zoomOut.click();
  await page.locator('button[title="Zoom out"]:disabled').waitFor();
  await page.getByTitle('Hide timer').click();
  await page.locator('.digits').waitFor({ state: 'hidden' });
  await page.getByTitle('Show timer').click();
  await page.mouse.move(1350, 300);
  await page.mouse.down();
  await page.mouse.move(50, 300, { steps: 6 });
  await page.mouse.up();
  await page.waitForFunction(() => document.querySelector('.snow').style.clipPath === 'inset(50%)');
  await page.getByTitle('Reset view').click();
  await page.waitForFunction(() => document.querySelector('.snow').style.clipPath !== 'inset(50%)');
  await page.keyboard.press('Escape');
  await page.locator('.shelf').waitFor();
  assert.equal((await saved(page)).clock.deadline, deadline);
});

test('the artist player is opt-in, uses verified IDs and is removed on close', async (t) => {
  const page = await openWorkspace(t, { mockPlayer: true });
  await page.getByTitle('Study music').click();
  await button(page, 'Artist picks').click();
  const external = page.getByTitle('Open That’s Amore on YouTube');
  assert.equal(await external.getAttribute('target'), '_blank');
  assert.equal(await page.locator('iframe').count(), 0);
  await page.getByTitle('Show Everybody Loves Somebody here').click();
  const player = page.locator('iframe');
  await player.waitFor();
  assert.equal(
    await player.getAttribute('src'),
    'https://www.youtube-nocookie.com/embed/z-2_OstpR5c',
  );
  await page.getByTitle('Close video').click();
  await player.waitFor({ state: 'detached' });
  await page.reload();
  await expectStatus(page, 'Start focus');
  assert.equal(await player.count(), 0);
});
