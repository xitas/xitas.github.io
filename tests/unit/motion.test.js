'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { loadScripts, fakeStorage } = require('./helpers.js');

// A page with a clock that only moves when it is told to.
function load({ stored = {}, reduced = false, scripts = ['Settings', 'Motion', 'Clock'] } = {}) {
  const localStorage = fakeStorage(stored);
  const media = { matches: reduced, addEventListener: (type, listener) => (media.changed = listener) };
  const documentEvents = {};
  const document = { documentElement: { dataset: {} }, hidden: false, addEventListener: (type, listener) => (documentEvents[type] = listener) };
  let now = 0;
  let next = null;
  const see = {};
  const timers = {
    setTimeout: (run, ms) => ((next = { run, at: now + ms }), 1),
    clearTimeout: () => (next = null),
    performance: { now: () => now },
    IntersectionObserver: class {
      constructor(listener) {
        see.tell = (target, isIntersecting) => listener([{ target, isIntersecting }]);
      }
      observe() {}
      unobserve() {}
    },
  };
  const loaded = loadScripts(scripts, { window: { localStorage, matchMedia: () => media }, document, ...timers });
  const pass = (ms) => {
    const end = now + ms;
    while (next && next.at <= end) {
      const { run, at } = next;
      now = at;
      next = null;
      run();
    }
    now = end;
  };
  return {
    ...loaded,
    localStorage,
    dataset: document.documentElement.dataset,
    pass,
    see: see.tell,
    hasTimer: () => next !== null,
    setReduced: (value) => ((media.matches = value), media.changed()),
    setHidden: (value) => ((document.hidden = value), documentEvents.visibilitychange()),
    time: () => now,
  };
}

test('moves at first, and remembers a pause', () => {
  const page = load();
  assert.equal(page.dataset.motion, 'on');
  page.Motion.toggle();
  assert.equal(page.dataset.motion, 'off');
  assert.deepEqual([...page.localStorage.items], [['home.motion', '"off"']]);
  const again = load({ stored: { 'home.motion': '"off"' } });
  assert.equal(again.Motion.isOn(), false);
  again.Motion.toggle();
  assert.equal(again.Motion.isOn(), true);
});

test('reduced motion on the device comes first, and can change while the page is open', () => {
  for (const stored of [{}, { 'home.motion': '"on"' }]) assert.equal(load({ reduced: true, stored }).dataset.motion, 'off');
  const page = load();
  page.setReduced(true);
  assert.equal(page.dataset.motion, 'off');
  page.Motion.toggle();
  assert.equal(page.dataset.motion, 'on', 'asked for on the page');
});

test('the clock runs only what can be seen', () => {
  const page = load();
  const runs = { a: 0, b: 0 };
  page.Clock.add('a', () => (runs.a++, 1000), { first: 1000 });
  page.Clock.add('b', () => (runs.b++, 1000), { first: 1000 });
  assert.equal(page.hasTimer(), false, 'nothing is on the screen yet');
  page.see('a', true);
  page.pass(3500);
  assert.deepEqual(runs, { a: 3, b: 0 });
  page.see('a', false);
  assert.equal(page.hasTimer(), false);
  page.pass(60_000);
  assert.deepEqual(runs, { a: 3, b: 0 });
  // It goes on with the time it had left, without catching up.
  page.see('a', true);
  page.pass(400);
  assert.equal(runs.a, 3);
  page.pass(200);
  assert.equal(runs.a, 4);
});

test('nothing runs while paused or in a hidden tab', () => {
  const page = load();
  let runs = 0;
  page.Clock.add('a', () => (runs++, 1000));
  page.see('a', true);
  page.pass(500);
  assert.equal(runs, 1);
  page.Motion.toggle();
  assert.equal(page.hasTimer(), false);
  page.pass(60_000);
  page.Motion.toggle();
  page.setHidden(true);
  assert.equal(page.hasTimer(), false);
  page.pass(60_000);
  assert.equal(runs, 1);
  page.setHidden(false);
  page.pass(600);
  assert.equal(runs, 2);
});

test('two demos never change at the same moment', () => {
  const page = load();
  const changes = [];
  for (const name of ['a', 'b', 'c', 'd']) {
    page.Clock.add(name, () => (changes.push(page.time()), 2000), { first: 1000, spaced: true });
    page.see(name, true);
  }
  page.pass(30_000);
  assert.ok(changes.length > 40);
  for (let i = 1; i < changes.length; i++) assert.ok(changes[i] - changes[i - 1] >= 400, `${changes[i - 1]} and ${changes[i]}`);
});

test('a removed job never runs again', () => {
  const page = load();
  page.Clock.add('a', () => 1000);
  page.see('a', true);
  page.Clock.remove('a');
  assert.equal(page.hasTimer(), false);
});
