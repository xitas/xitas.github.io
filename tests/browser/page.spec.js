'use strict';

const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { test, expect } = require('@playwright/test');
const { PHONES, SITE, parts, checkPhone } = require('./helpers.js');
const { loadScripts } = require('../unit/helpers.js');

const { Tools } = loadScripts(['Tools']);

const DARK = 'rgb(28, 28, 28)';
const LIGHT = 'rgb(242, 242, 242)';
const body = (page) => page.locator('body');

// Everything that goes wrong, and every request.
function listen(context) {
  const found = { requests: [], problems: [] };
  context.on('request', (request) => found.requests.push(request.url()));
  context.on('weberror', (error) => found.problems.push(error.error().message));
  context.on('console', (message) => message.type() === 'error' && found.problems.push(message.text()));
  return found;
}

test('the menu has the theme, which is remembered, and GitHub', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.goto('/');
  await expect(body(page)).toHaveCSS('background-color', DARK);
  const { menu } = parts(page);
  await menu.click();
  const choose = (name) => page.getByRole('group', { name: 'Theme' }).getByRole('button', { name });
  await expect(choose('System')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByRole('link', { name: 'GitHub', exact: true })).toHaveAttribute('href', 'https://github.com/xitas');
  await choose('Light').click();
  await expect(body(page)).toHaveCSS('background-color', LIGHT);
  await page.keyboard.press('Escape');
  await expect(menu).toBeFocused();
  await expect(menu).toHaveAttribute('aria-expanded', 'false');
  await page.reload();
  await expect(body(page)).toHaveCSS('background-color', LIGHT);
});

test('asks nobody else, and leaves the settings of the other apps alone', async ({ page, context, baseURL }) => {
  const found = listen(context);
  const others = { 'pixelstudio.theme': '"dark"', 'httpcodes.favorites': '[404]', theme: 'x' };
  await page.goto('/robots.txt');
  await page.evaluate((items) => Object.entries(items).forEach(([key, value]) => localStorage.setItem(key, value)), others);
  await page.goto('/');
  const { field, motion, menu } = parts(page);
  await field.fill('compress');
  await field.press('ArrowDown');
  await motion.click();
  await menu.click();
  await page.getByRole('button', { name: 'Dark theme' }).click();
  await page.mouse.wheel(0, 2000);
  await page.goto('/nowhere/at/all');
  await expect(page.locator('html')).toHaveAttribute('data-ready', 'true');
  expect(found.requests.length).toBeGreaterThan(15);
  expect(found.requests.filter((url) => !url.startsWith(baseURL))).toEqual([]);
  // The browser itself reports the status of the wrong address.
  expect(found.problems.filter((text) => !/404/.test(text))).toEqual([]);
  const saved = await page.evaluate(() => ({ ...localStorage }));
  expect(saved).toEqual({ ...others, 'home.motion': '"off"', 'home.theme': '"dark"' });
  expect(await page.evaluate(() => navigator.serviceWorker?.getRegistrations().then((list) => list.length))).toBe(0);
});

test('the first screen shows the headline, the command line and the beginning of Images', async ({ page }) => {
  for (const size of [{ width: 1280, height: 800 }, PHONES[0]]) {
    await page.setViewportSize(size);
    await page.goto('/');
    await expect(page.getByRole('heading', { level: 1 })).toBeInViewport({ ratio: 1 });
    await expect(page.locator('#command')).toBeInViewport({ ratio: 1 });
    await expect(page.getByRole('heading', { name: 'Images' })).toBeInViewport({ ratio: 1 });
    await expect(page.locator('.card').first()).toBeInViewport({ ratio: 0.3 });
  }
});

for (const size of PHONES) {
  test(`on a phone with ${size.width} px everything fits, and only PixelStudio has its demo`, async ({ page }) => {
    await page.setViewportSize(size);
    await page.goto('/');
    const { field, menu } = parts(page);
    await checkPhone(page);
    // Every task has room in a row of one height: the page stays still under the examples.
    await field.focus();
    for (const { text } of Tools.tasks) {
      await field.fill(text);
      const heights = await page.getByRole('option').evaluateAll((rows) => rows.map((row) => Math.round(row.getBoundingClientRect().height)));
      expect(new Set(heights), text).toEqual(new Set([44]));
    }
    await expect(page.locator('.demo').filter({ visible: true })).toHaveCount(1);
    await expect(page.locator('.tall .demo')).toBeVisible();
    await menu.click();
    await checkPhone(page);
    await page.keyboard.press('Escape');
    for (const text of ['photo', 'a'.repeat(100)]) {
      await field.fill(text);
      await checkPhone(page);
    }
    await page.goto('/pixelstduio/');
    await expect(page.locator('#suggestion a')).toBeVisible();
    await checkPhone(page);
  });
}

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  test('the page has all links, finished demos and nothing that does not work', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('.card')).toHaveCount(Tools.list.length);
    for (const card of await page.locator('.card').all()) await expect(card.locator('a.go')).toBeVisible();
    await expect(page.getByRole('link', { name: 'Compress', exact: true })).toHaveAttribute('href', `${SITE}/pixelstudio/#compress`);
    await expect(page.getByText('2 matches')).toHaveCSS('opacity', '1');
    await expect(page.getByRole('button')).toHaveCount(0);
    await expect(page.getByRole('combobox')).toHaveCount(0);
    await expect(page.locator('#results').getByRole('link')).toHaveCount(4);
  });
});

test('a wrong address shows the 404 page, with a suggestion where there is one', async ({ page }) => {
  for (const [address, suggestion] of [['/pixelstduio/some/thing.html', 'Did you mean PixelStudio?'], ['/pixelpeek/', 'Did you mean PixelStudio · Inspect?'], ['/blog/2020/<b>x', '']]) {
    const response = await page.goto(address);
    expect(response.status()).toBe(404);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('There is nothing at this address.');
    await expect(page.locator('html')).toHaveAttribute('data-ready', 'true');
    await expect(page.locator('#suggestion')).toHaveText(suggestion);
    await expect(page.locator('h1')).toHaveCSS('font-weight', '720'); // The styles are there, at any depth.
  }
  const { field, chosen } = parts(page);
  await page.keyboard.press('/');
  await expect(field).toBeFocused();
  await page.keyboard.type('qr');
  await expect(chosen).toHaveText(/Make a QR code/);
  await page.getByRole('link', { name: 'all the tools' }).click();
  await expect(page.getByRole('heading', { name: 'Everyday' })).toBeVisible();
});

test('the page works from a file', async ({ page, context }) => {
  const found = listen(context);
  await page.goto(pathToFileURL(path.join(__dirname, '..', '..', 'index.html')).href);
  await parts(page).field.fill('regex');
  await expect(parts(page).chosen).toHaveText(/RegexLab/);
  expect(found.problems).toEqual([]);
});

test('nothing jumps while the page loads', async ({ page, browserName }) => {
  test.skip(browserName !== 'chromium', 'Only Chromium measures it');
  await page.addInitScript(() => {
    window.jumps = 0;
    new PerformanceObserver((list) => list.getEntries().forEach(({ value }) => (window.jumps += value))).observe({ type: 'layout-shift', buffered: true });
  });
  for (const size of [{ width: 1280, height: 800 }, ...PHONES]) {
    await page.setViewportSize(size);
    await page.goto('/', { waitUntil: 'networkidle' });
    expect(await page.evaluate(() => window.jumps)).toBe(0);
  }
});
