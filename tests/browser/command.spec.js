'use strict';

const { test, expect } = require('@playwright/test');
const { SITE, parts, standIn, openStill } = require('./helpers.js');
const { loadScripts } = require('../unit/helpers.js');

const { Tools } = loadScripts(['Tools']);

test('types examples by itself, until someone uses it', async ({ page }) => {
  await openStill(page);
  const { field, options, example, announced } = parts(page);
  await expect(example).toHaveText('make a photo smaller');
  await page.clock.runFor(5000);
  await expect(example).toHaveText(/^choose/);
  await page.clock.runFor(2500);
  await expect(example).toHaveText('choose the right http code');
  await expect(page.locator('#results .result').first()).toHaveText(/Choose the right HTTP code/);
  // Not for screen readers: no options, nothing said, nothing in the field.
  await expect(options).toHaveCount(0);
  await expect(announced).toHaveText('');
  await expect(field).toHaveValue('');
  await expect(field).toHaveAttribute('aria-expanded', 'false');

  await field.focus();
  await expect(example).toHaveText('What do you want to do?');
  await expect(options).toHaveCount(4);
  await page.clock.runFor(20_000);
  await expect(example).toHaveText('What do you want to do?');
  // Also not after leaving it.
  await field.blur();
  await page.clock.runFor(20_000);
  await expect(example).toHaveText('What do you want to do?');
});

test('works with the keyboard alone', async ({ page, context }) => {
  await standIn(context);
  await page.goto('/');
  const { field, options, chosen, announced, example } = parts(page);
  await page.keyboard.press('/');
  await expect(field).toBeFocused();
  await expect(field).toHaveValue('');
  await expect(chosen).toHaveCount(0);

  await page.keyboard.type('pasword');
  await expect(example).toHaveText('');
  await expect(chosen).toHaveText(/Make a strong password/);
  await expect(announced).toHaveText(`${await options.count()} results`);
  await page.keyboard.press('ArrowDown');
  await expect(chosen).toHaveText(/Make a passphrase or a PIN/);
  await expect(field).toHaveAttribute('aria-activedescendant', await chosen.getAttribute('id'));
  await page.keyboard.press('ArrowUp');
  await page.keyboard.press('ArrowUp');
  await expect(options.last()).toHaveAttribute('aria-selected', 'true');
  await expect(field).toBeFocused();

  await page.keyboard.press('Escape');
  await expect(field).toHaveValue('');
  await expect(chosen).toHaveCount(0);

  await page.keyboard.type('exif');
  await expect(chosen).toHaveText(/PixelStudio · Inspect/);
  const opened = context.waitForEvent('page');
  await page.keyboard.press('ControlOrMeta+Enter');
  expect((await opened).url()).toBe(`${SITE}/pixelstudio/#inspect`);
  await expect(field).toHaveValue('exif');

  await page.bringToFront();
  await field.press('Enter');
  await expect(page).toHaveURL(`${SITE}/pixelstudio/#inspect`);
});

test('says when nothing is found, and shows all tools', async ({ page }) => {
  await page.goto('/');
  const { field, options, chosen, announced } = parts(page);
  await field.fill('<img src=x>zzzz');
  await expect(page.locator('#nothing')).toHaveText('Nothing found for “<img src=x>zzzz”. These are all the tools:');
  await expect(options).toHaveCount(Tools.list.length);
  await expect(page.locator('main img')).toHaveCount(0);
  await expect(announced).toHaveText(`Nothing found. All ${Tools.list.length} tools are shown.`);
  await field.press('Enter'); // Nothing is chosen, so nothing opens.
  await expect(chosen).toHaveCount(0);
  await expect(page).toHaveURL('/');
  await field.press('ArrowUp');
  await expect(chosen).toHaveText(new RegExp(Tools.list.at(-1).name));
  await expect(chosen).toBeInViewport({ ratio: 0.9 });
  await field.fill('gps');
  await expect(page.locator('#nothing')).toBeHidden();
  await expect(options).toHaveCount(2);
});

test('a slash can be typed, and a result can be clicked', async ({ page, context }) => {
  await standIn(context);
  await page.goto('/');
  const { field, options } = parts(page);
  await field.click();
  await page.keyboard.type('qr/');
  await expect(field).toHaveValue('qr/');
  await options.first().click();
  await expect(page).toHaveURL(`${SITE}/quick-qr/`);
});
