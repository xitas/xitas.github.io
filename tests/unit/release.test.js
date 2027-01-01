'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { ROOT, read } = require('./helpers.js');

test('shared links have a title, a description, an address and a picture', () => {
  const html = read('index.html');
  const content = (name) => html.match(new RegExp(`<meta (?:name|property)="${name}" content="([^"]*)">`))?.[1];
  const home = 'https://xitas.github.io/';
  assert.equal(content('og:title'), html.match(/<title>([^<]*)<\/title>/)[1]);
  assert.equal(content('og:description'), content('description'));
  assert.ok(content('description').length <= 160);
  assert.equal(content('og:url'), home);
  assert.ok(html.includes(`<link rel="canonical" href="${home}">`));
  assert.ok(content('og:image:alt') && content('twitter:card') === 'summary_large_image');
  const bytes = fs.readFileSync(path.join(ROOT, content('og:image').slice(home.length)));
  assert.deepEqual([bytes.readUInt32BE(16), bytes.readUInt32BE(20)], [1280, 640]);
  assert.deepEqual([content('og:image:width'), content('og:image:height')], ['1280', '640']);
});

test('the version is the same everywhere', () => {
  const { version } = JSON.parse(read('package.json'));
  const lock = JSON.parse(read('package-lock.json'));
  assert.deepEqual([lock.version, lock.packages[''].version], [version, version]);
  assert.match(read('CHANGELOG.md').match(/^## .*$/m)[0], new RegExp(`^## ${version.replaceAll('.', '\\.')} — \\d{4}-\\d\\d-\\d\\d$`));
});
