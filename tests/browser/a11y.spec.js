'use strict';

// Accessibility rules, checked with axe in both themes, on a computer and a phone.
// It runs in Chromium only.
const { test, expect } = require('@playwright/test');
const { PHONES, parts } = require('./helpers.js');
const { loadScripts } = require('../unit/helpers.js');

const { Tools } = loadScripts(['Tools']);

const AXE = require.resolve('axe-core/axe.min.js');

// Playwright adds axe as an inline script, which the policy of the page forbids.
test.use({ bypassCSP: true });

async function audit(page, where, problems) {
  if (!(await page.evaluate(() => 'axe' in window))) await page.addScriptTag({ path: AXE });
  const found = await page.evaluate(async () => {
    const { violations } = await window.axe.run(document, { resultTypes: ['violations'] });
    return violations.flatMap(({ id, nodes }) => nodes.map(({ target, failureSummary }) => `${id}: ${target} ${failureSummary}`));
  });
  problems.push(...found.map((problem) => `${where}: ${problem}`));
}

const SIZES = { computer: {}, phone: { viewport: PHONES[0], isMobile: true, hasTouch: true } };

for (const [size, options] of Object.entries(SIZES)) {
  for (const colorScheme of ['dark', 'light']) {
    test.describe(`${size}, ${colorScheme}`, () => {
      test.use({ ...options, colorScheme, contextOptions: { reducedMotion: 'reduce' } });

      test(`axe: both pages, ${size}, ${colorScheme}`, async ({ page }) => {
        const problems = [];
        const { field, menu, options: results } = parts(page);
        await page.goto('/');
        await audit(page, 'the page', problems);
        // Every state of every demo.
        for (let step = 0; step < 8; step++) {
          await page.evaluate((value) => document.querySelectorAll('.card[data-hold]').forEach((card) => (card.dataset.step = value % card.dataset.hold.split(' ').length)), step);
          await audit(page, `step ${step} of the demos`, problems);
        }
        for (const [text, count] of [['gps', 2], ['zzzz', Tools.list.length]]) {
          await field.fill(text);
          await expect(results).toHaveCount(count);
          await audit(page, `the results for ${text}`, problems);
        }
        await menu.click();
        await audit(page, 'the menu', problems);
        await page.goto('/quikqr/');
        await expect(page.locator('#suggestion a')).toBeVisible();
        await audit(page, 'the page for wrong addresses', problems);
        expect(problems).toEqual([]);
      });
    });
  }
}

test('the keyboard reaches every link once, in order, and nothing in a demo', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  const expected = await page.evaluate(() => [...document.querySelectorAll('a, button, input')].filter((node) => node.tabIndex >= 0 && node.checkVisibility()).length);
  const reached = [];
  for (let i = 0; i < expected; i++) {
    await page.keyboard.press('Tab');
    reached.push(await page.evaluate(() => {
      const node = document.activeElement;
      return node.closest('[aria-hidden="true"]') ? 'hidden' : node.textContent || node.id;
    }));
  }
  expect(reached).not.toContain('hidden');
  expect(reached[0]).toBe('Skip to the content');
  expect(reached).toContain('query');
  expect(reached.at(-1)).toBe('Code on GitHub');
});

// A window of 1280 × 800 at 200% has room for 640 × 400.
test('at 200% zoom everything fits', async ({ page }) => {
  await page.setViewportSize({ width: 640, height: 400 });
  for (const address of ['/', '/nowhere/']) {
    await page.goto(address);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0);
  }
});
