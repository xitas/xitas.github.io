'use strict';

const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..', '..');
const read = (name) => fs.readFileSync(path.join(ROOT, name), 'utf8');

// Settings → settings.js
const fileOf = (name) => `assets/js/${name.toLowerCase()}.js`;

// Runs page scripts together, the way <script> tags share globals, and returns
// their globals. `globals` are what the browser would give them.
function loadScripts(names, globals = {}) {
  const given = { window: {}, document: {}, ...globals };
  const source = names.map((name) => read(fileOf(name))).join('\n');
  return new Function(...Object.keys(given), `${source}\nreturn { ${names.join(', ')} };`)(...Object.values(given));
}

function fakeStorage(initial = {}) {
  const items = new Map(Object.entries(initial));
  return {
    items,
    getItem: (key) => (items.has(key) ? items.get(key) : null),
    setItem: (key, value) => void items.set(key, String(value)),
  };
}

module.exports = { ROOT, read, loadScripts, fakeStorage };
