'use strict';

const { test, expect } = require('@playwright/test');
const { parts, openStill, watch, changes } = require('./helpers.js');

test('only demos on the screen move', async ({ page }) => {
  await openStill(page);
  await watch(page);
  // Spaced out, as the real page tells what is on the screen between the steps.
  const run = async (ms) => {
    for (let passed = 0; passed < ms; passed += 1000) await page.clock.runFor(1000);
    return new Set(await changes(page));
  };
  const top = await run(15_000);
  for (const name of ['PixelStudio', 'SVGStudio', 'Favicon Maker']) expect(top).toContain(name);
  for (const name of ['JWT Decoder', 'Unit Converter', 'Quick QR']) expect(top).not.toContain(name);

  await parts(page).card('quick-qr').scrollIntoViewIfNeeded();
  await expect(parts(page).card('quick-qr')).toBeInViewport();
  await expect.poll(async () => (await run(5000)).has('PixelStudio')).toBe(false);
  const bottom = await run(15_000);
  for (const name of ['Unit Converter', 'Password Generator', 'Quick QR']) expect(bottom).toContain(name);
  for (const name of ['PixelStudio', 'SVGStudio', 'Favicon Maker']) expect(bottom).not.toContain(name);
});

test('"Pause motion" stops everything and is remembered', async ({ page }) => {
  await openStill(page);
  const { motion, example, card } = parts(page);
  await page.clock.runFor(3800); // In the middle of the second example.
  await expect(motion).toHaveText(/Pause motion/);
  await motion.click();
  await expect(page.getByRole('button', { name: 'Play motion' })).toBeVisible();
  await expect(example).toHaveText('choose the right http code'); // A whole one.
  await watch(page);
  await page.clock.runFor(60_000);
  expect(await changes(page)).toEqual([]);

  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-ready', 'true');
  await expect(page.getByRole('button', { name: 'Play motion' })).toBeVisible();
  await watch(page);
  await page.clock.runFor(60_000);
  expect(await changes(page)).toEqual([]);

  const before = await card('pixelstudio').getAttribute('data-step');
  await motion.click();
  await page.clock.runFor(4000);
  await expect(card('pixelstudio')).not.toHaveAttribute('data-step', before);
});

test('with reduced motion all stand still from the start, in a finished state', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.addInitScript(() => localStorage.setItem('home.motion', '"on"'));
  await openStill(page);
  await watch(page);
  await page.clock.runFor(60_000);
  expect(await changes(page)).toEqual([]);
  const { card, example } = parts(page);
  await expect(example).toHaveText('make a photo smaller');
  for (const [id, text] of [['regexlab', '2 matches'], ['jwt-decode', 'signature: valid ✓'], ['password-generator', 'Excellent'], ['text-diff', '+ return items.slice(0, limit);']]) {
    await expect(card(id).getByText(text, { exact: true }).last()).toHaveCSS('opacity', '1');
  }
  const moving = await page.evaluate(() => [...document.querySelectorAll('*')].filter((node) => !/^(?:0s(?:, )?)+$/.test(getComputedStyle(node).transitionDuration)).length);
  expect(moving).toBe(0);
});

test('the frame of the crop is 16:9 in every window', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  for (const width of [1280, 1000, 600, 320]) {
    await page.setViewportSize({ width, height: 800 });
    for (const step of ['4', '5']) {
      const { across, down } = await parts(page).card('pixelstudio').evaluate((card, value) => {
        card.dataset.step = value;
        const box = (name) => card.querySelector(name).getBoundingClientRect();
        return { across: box('.top').width, down: box('.left').height };
      }, step);
      expect(across / down).toBeCloseTo(16 / 9, 2);
    }
  }
});
