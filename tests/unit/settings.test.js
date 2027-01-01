'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { loadScripts, fakeStorage } = require('./helpers.js');

const load = (window) => loadScripts(['Settings'], { window }).Settings;

test('saves values under the home. prefix and reads them back', () => {
  const localStorage = fakeStorage();
  const settings = load({ localStorage });
  assert.equal(settings.set('options', { grid: 10 }), true);
  assert.deepEqual([...localStorage.items.keys()], ['home.options']);
  assert.deepEqual(load({ localStorage }).get('options'), { grid: 10 });
});

test('ignores keys that belong to other apps on the origin', () => {
  const settings = load({ localStorage: fakeStorage({ theme: '"dark"' }) });
  assert.equal(settings.get('theme', 'none'), 'none');
});

test('returns the fallback for missing and unreadable values', () => {
  const settings = load({ localStorage: fakeStorage({ 'home.bad': '{oops' }) });
  assert.equal(settings.get('missing'), null);
  assert.equal(settings.get('missing', 7), 7);
  assert.equal(settings.get('bad', 7), 7);
});

test('keeps values in memory when storage access throws', () => {
  const settings = load({
    get localStorage() {
      throw new Error('blocked');
    },
  });
  assert.equal(settings.get('theme', 'system'), 'system');
  assert.equal(settings.set('theme', 'dark'), false);
  assert.equal(settings.get('theme', 'system'), 'dark');
});

test('a value that could not be saved wins over the older saved one', () => {
  const localStorage = fakeStorage({ 'home.theme': '"light"' });
  const save = localStorage.setItem;
  localStorage.setItem = () => {
    throw new Error('quota exceeded');
  };
  const settings = load({ localStorage });
  settings.set('theme', 'dark');
  assert.equal(settings.get('theme'), 'dark');

  localStorage.setItem = save;
  assert.equal(settings.set('theme', 'system'), true);
  assert.equal(settings.get('theme'), 'system');
});
