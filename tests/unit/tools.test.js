'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { read, loadScripts } = require('./helpers.js');
const { build } = require('../../tools/update-page.js');

const { Tools } = loadScripts(['Tools']);
const html = read('index.html');
const decode = (text) => text.replaceAll('&lt;', '<').replaceAll('&gt;', '>').replaceAll('&quot;', '"').replaceAll('&amp;', '&');

test('every entry is complete', () => {
  assert.equal(new Set(Tools.list.map(({ id }) => id)).size, Tools.list.length);
  for (const { id, name, line, category, icon, tasks, links, card } of Tools.list) {
    assert.match(id, /^[a-z-]+$/);
    assert.ok(name && line.endsWith('.') && line.length <= 60, id);
    assert.ok(Tools.categories.includes(category), id);
    assert.ok([16, 32].includes(icon.grid) && /^<(path|circle) /.test(icon.shapes), id);
    assert.doesNotMatch(icon.shapes, /style=|script|href/i, id);
    assert.ok(['', 'tall', 'wide'].includes(card), id);
    assert.ok(tasks.length > 0, id);
    for (const { text, words, at = '#' } of tasks) assert.ok(text && /^[a-z\d ]+$/.test(words) && at.startsWith('#'), `${id}: ${text}`);
    for (const { text, at } of links) assert.ok(text && at.startsWith('#'), id);
  }
});

test('the tools are in their categories, and PixelPeek is not one of them', () => {
  const first = {
    Images: ['PixelStudio', 'SVGStudio', 'Favicon Maker'],
    'Text and code': ['httpcodes', 'Text Diff', 'RegexLab', 'JSON Prettify', 'JWT Decoder'],
    Everyday: ['Unit Converter', 'Password Generator', 'Quick QR'],
  };
  assert.deepEqual(Tools.categories, Object.keys(first));
  for (const category of Tools.categories) {
    const names = Tools.inCategory(category).map(({ name }) => name);
    for (const name of first[category]) assert.ok(names.includes(name), name);
  }
  assert.ok(Tools.list.every(({ name }) => !/pixel-?peek/i.test(name)));
});

test('the pages, the sitemap and the README are what tools.js says', () => {
  for (const [name, content] of Object.entries(build())) assert.equal(read(name).replaceAll('\r\n', '\n'), content, `${name}: run npm run page`);
});

// Without the code that writes the page, so that a mistake there is found too.
test('the page has a plain link with name and line for every tool, and one for every button', () => {
  const cards = html.match(/<article [^]*?<\/article>/g);
  assert.equal(cards.length, Tools.list.length);
  cards.forEach((card, i) => {
    const { name, line, address, links } = Tools.list[i];
    assert.ok(card.includes(`<h3><a class="go" href="${address}">${name}</a></h3><p>${line}</p>`), name);
    const buttons = [...card.matchAll(/<a class="chip" href="([^"]+)">([^<]+)/g)].map(([, href, text]) => [decode(href), decode(text)]);
    assert.deepEqual(buttons, links.map(({ text, at }) => [address + at, text]), name);
  });
  assert.match(html, /<!-- count -->[A-Z][a-z]+<!-- \/count --> small apps/);
  if (Tools.list.length === 11) assert.ok(html.includes('>Eleven<'));
});

test('the sitemap has the page and every tool', () => {
  const addresses = [...read('sitemap.xml').matchAll(/<loc>([^<]+)<\/loc>/g)].map(([, address]) => address);
  assert.deepEqual(addresses, ['https://xitas.github.io/', ...Tools.list.map(({ id }) => `https://xitas.github.io/${id}/`)]);
  assert.match(read('robots.txt'), /^Sitemap: https:\/\/xitas\.github\.io\/sitemap\.xml$/m);
  assert.doesNotMatch(read('robots.txt'), /Disallow/);
});
