'use strict';

const { expect } = require('@playwright/test');

const PHONES = [{ width: 390, height: 844 }, { width: 320, height: 568 }];
const SITE = 'https://xitas.github.io';
const START = Date.UTC(2027, 0, 1);

// What the tests need of the page, by the names a person sees.
const parts = (page) => ({
  field: page.getByRole('combobox', { name: 'What do you want to do?' }),
  options: page.getByRole('option'),
  chosen: page.getByRole('option', { selected: true }),
  announced: page.getByRole('status'),
  example: page.locator('#example'),
  motion: page.getByRole('button', { name: /^(Pause|Play) motion$/ }),
  menu: page.getByRole('button', { name: 'Menu' }),
  card: (id) => page.locator('.card', { has: page.locator(`a.go[href="${SITE}/${id}/"]`) }),
});

// The tools are other projects: a page with their address stands in for them.
const standIn = (context) =>
  context.route(`${SITE}/**`, (route) => route.fulfill({ contentType: 'text/html', body: '<title>A tool</title>' }));

// Opens a page whose clock moves only when a test says so.
async function openStill(page, address = '/') {
  await page.clock.install({ time: START });
  await page.clock.pauseAt(START + 1000);
  await page.goto(address);
  await expect(page.locator('html')).toHaveAttribute('data-ready', 'true');
}

// Counts the changes in the page from now on.
const watch = (page) =>
  page.evaluate(() => {
    window.changes = [];
    new MutationObserver((list) => window.changes.push(...list.map(({ target }) => (target.closest?.('.card') ?? target.parentElement?.closest('.card'))?.querySelector('h3').textContent ?? target.className ?? '')))
      .observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true });
  });
const changes = (page) => page.evaluate(() => window.changes.splice(0));

// Every control that can be seen has room for a finger, and nothing is wider than
// the screen. The link of a card is as large as the card.
async function checkPhone(page) {
  const problems = await page.evaluate(() => {
    const list = [];
    const { scrollWidth, clientWidth } = document.documentElement;
    if (scrollWidth > clientWidth) list.push(`${scrollWidth - clientWidth} px too wide`);
    for (const node of document.querySelectorAll('button, a, input')) {
      if (!node.checkVisibility() || node.closest('.skip-link')) continue;
      const { width, height } = (node.matches('.go') ? node.closest('.card') : node).getBoundingClientRect();
      if (Math.min(width, height) < 43.9) list.push(`${node.localName} “${node.textContent.slice(0, 20)}” is ${Math.round(width)} × ${Math.round(height)}`);
    }
    if (parseFloat(getComputedStyle(document.getElementById('query')).fontSize) < 16) list.push('small field');
    return list;
  });
  expect(problems).toEqual([]);
}

module.exports = { PHONES, SITE, parts, standIn, openStill, watch, changes, checkPhone };
