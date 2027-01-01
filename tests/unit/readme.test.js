'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { ROOT } = require('./helpers.js');
const { DEFAULT_PORT } = require('../../tools/serve.js');

const read = (name) => fs.readFileSync(path.join(ROOT, name), 'utf8');
const readme = read('README.md');

const files = (folder) => fs.readdirSync(path.join(ROOT, folder));

// Everything it points to in the repository, in Markdown and in HTML.
const paths = [...readme.matchAll(/\]\(([^)\s]+)\)|\b(?:href|src|srcset)="([^"]+)"/g)]
  .map(([, markdown, address]) => markdown ?? address)
  .filter((address) => !/^(?:https?:|#)/.test(address));

test('links and pictures exist, with the same upper and lower case', () => {
  assert.ok(paths.length > 8);
  for (const each of paths) {
    let folder = '.';
    for (const name of each.split('/')) {
      assert.ok(files(folder).includes(name), each);
      folder = path.join(folder, name);
    }
  }
});

test('the pictures are in media/, described and small', () => {
  for (const [tag] of readme.matchAll(/<img\b[^>]*>/g)) {
    const alt = tag.match(/\balt="([^"]*)"/)?.[1];
    assert.notEqual(alt, undefined, tag);
    if (tag.includes('src="media/')) assert.ok(alt.length > 40, tag);
  }
  const limits = { 'demo.gif': 3 * 1024, 'social-preview.png': 1024 };
  for (const name of files('media')) {
    if (name !== 'social-preview.png') assert.ok(paths.includes(`media/${name}`), `${name} is not used`);
    const { size } = fs.statSync(path.join(ROOT, 'media', name));
    assert.ok(size < (limits[name] ?? 400) * 1024, `${name} has ${size} bytes`);
  }
});

test('the project structure lists every script with its global, and every tool', () => {
  const tree = readme.match(/## Project structure\s+```\s([^`]*)```/)[1];
  const lines = tree.split(/\r?\n/);
  for (const name of files('assets/js').filter((each) => each.endsWith('.js'))) {
    const line = lines.find((each) => each.includes(` ${name} `));
    const defined = fs.readFileSync(path.join(ROOT, 'assets', 'js', name), 'utf8').match(/^const (\w+) = \(/m)[1];
    assert.ok(line?.endsWith(`(global: ${defined})`), name);
  }
  for (const name of files('tools')) assert.ok(tree.includes(`── ${name} `), name);
});

test('every command exists, and every script is described', () => {
  const { scripts } = JSON.parse(read('package.json'));
  for (const [, name] of readme.matchAll(/`npm run ([\w:-]+)`/g)) assert.ok(scripts[name], name);
  for (const name of Object.keys(scripts)) assert.ok(readme.includes(name), name);
});

test('the address and the Playwright version are the current ones', () => {
  assert.ok(readme.includes(`http://127.0.0.1:${DEFAULT_PORT}/`));
  const { version } = JSON.parse(read('package-lock.json')).packages['node_modules/@playwright/test'];
  const images = [...readme.matchAll(/playwright:v([\d.]+)-noble/g)].map(([, tag]) => tag);
  assert.ok(images.length > 0);
  for (const tag of images) assert.equal(tag, version);
});
