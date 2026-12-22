import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { before, after } from 'node:test';
import { chromium } from 'playwright';

const url = new URL(process.env.KOHI_URL || 'http://127.0.0.1:5201/');
let browser;

before(async () => {
  browser = await chromium.launch({
    channel: process.env.KOHI_CHROME,
    args: ['--mute-audio'],
    timeout: 30_000,
  });
  await mkdir('test-results', { recursive: true });
});
after(async () => browser?.close());

// Each scenario gets a fresh browser profile. Only the explicit second-tab test shares storage.
export async function openWorkspace(t, { mobile = false, mockPlayer = false } = {}) {
  const viewport = mobile ? { width: 390, height: 844 } : { width: 1440, height: 900 };
  const context = await browser.newContext({ viewport, timezoneId: 'America/Chicago' });
  const failures = [];
  t.after(async () => {
    await context.close();
    assert.deepEqual(failures, []);
  });
  context.setDefaultTimeout(10000);
  const playerOrigin = 'https://www.youtube-nocookie.com';
  if (mockPlayer) {
    await context.route(playerOrigin + '/embed/**', (route) =>
      route.fulfill({ contentType: 'text/html', body: '<p>Test video frame</p>' }),
    );
  }
  context.on('page', (page) => page.on('pageerror', (error) => failures.push(error.message)));
  context.on('request', (request) => {
    if (mockPlayer && request.url().startsWith(playerOrigin + '/embed/')) return;
    if (new URL(request.url()).origin !== url.origin)
      failures.push('Unexpected external request: ' + request.url());
  });
  context.on('response', (response) => {
    if (response.status() >= 400) failures.push(response.status() + ' ' + response.url());
  });
  const page = await context.newPage();
  const response = await page.goto(url.href);
  assert.equal(response.status(), 200);
  await expectStatus(page, 'Start focus');
  return page;
}

export function saved(page) {
  return page.evaluate(() => JSON.parse(localStorage.getItem('kohi.web.v1')));
}

export function expectStatus(page, value) {
  return page.locator('.primary').filter({ hasText: value }).waitFor();
}

export async function closePanel(page) {
  await page.keyboard.press('Escape');
  await page.getByRole('dialog').waitFor({ state: 'hidden' });
}

export async function capture(page, name) {
  await page.evaluate(async () => {
    await document.fonts.ready;
    await document.querySelector('.backdrop img').decode();
  });
  await page.screenshot({ path: 'test-results/' + name + '.png', animations: 'disabled' });
}
