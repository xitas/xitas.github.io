'use strict';

// The main paths, in WebKit, Safari's engine.
const { test, expect } = require('@playwright/test');
const { PHONES, SITE, parts, standIn, openStill, checkPhone } = require('./helpers.js');

test('the command line finds a tool and opens it', async ({ page, context }) => {
  await standIn(context);
  await page.goto('/');
  const { field, chosen } = parts(page);
  await page.keyboard.press('/');
  await page.keyboard.type('webp');
  await expect(chosen).toHaveText(/PixelStudio · Convert/);
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(`${SITE}/pixelstudio/#convert`);
});

test('the demos move and can be paused', async ({ page }) => {
  await openStill(page);
  const { card, motion } = parts(page);
  await page.clock.runFor(4000);
  await expect(card('pixelstudio')).not.toHaveAttribute('data-step', '3');
  await motion.click();
  const step = await card('pixelstudio').getAttribute('data-step');
  await page.clock.runFor(30_000);
  await expect(card('pixelstudio')).toHaveAttribute('data-step', step);
});

test('fits on a phone, and the theme can be changed', async ({ page }) => {
  await page.setViewportSize(PHONES[0]);
  await page.goto('/');
  await checkPhone(page);
  await parts(page).menu.click();
  await page.getByRole('button', { name: 'Light theme' }).click();
  await expect(page.locator('body')).toHaveCSS('background-color', 'rgb(242, 242, 242)');
});

test('a wrong address shows the 404 page', async ({ page }) => {
  await page.goto('/quikqr/deep/er/');
  await expect(page.locator('#suggestion')).toHaveText('Did you mean Quick QR?');
});
