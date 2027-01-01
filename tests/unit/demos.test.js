'use strict';

// Everything that a demo shows is worked out again here. The texts are taken from
// the page, so that it is the page that is checked.
const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const http = require('node:http');
const { read, loadScripts } = require('./helpers.js');
const { readQr } = require('./read-qr.js');

const { Tools } = loadScripts(['Tools']);
const html = read('index.html');
const cards = html.match(/<article [^]*?<\/article>/g);
const card = (id) => cards[Tools.list.findIndex((tool) => tool.id === id)];
const demo = (id) => card(id).match(/<div class="demo"[^]*?(?=<div class="foot">)/)[0];
const text = (markup) => markup.replace(/<[^>]+>/g, '').replaceAll('&lt;', '<').replaceAll('&gt;', '>').replaceAll('&amp;', '&').trim();
const all = (id, pattern) => [...demo(id).matchAll(pattern)].map((match) => match.slice(1).map(text));

test('every demo is hidden from screen readers, with nothing to focus', () => {
  for (const { id } of Tools.list) {
    assert.match(demo(id), /^<div class="demo" aria-hidden="true">/, id);
    assert.doesNotMatch(demo(id), /<(?:a|button|input|select|textarea|iframe|video|audio|summary)\b|tabindex|contenteditable|\bid="(?!scene")/, id);
    assert.ok(text(demo(id)) || demo(id).includes('<svg'), id);
  }
  // The lit copies of the buttons are decoration too.
  for (const [tag] of html.matchAll(/<span class="lit"[^>]*>/g)) assert.match(tag, /aria-hidden="true"/);
});

test('each demo has a time for every step, and they stay calm', () => {
  for (const { id } of Tools.list) {
    // A new tool may have none yet.
    const [, still, hold] = card(id).match(/data-step="(\d)" data-hold="([\d ]+)"/) ?? [];
    if (!hold) continue;
    const holds = hold.split(' ').map(Number);
    const used = new Set([...card(id).matchAll(/data-on="([^"]*)"/g)].flatMap(([, steps]) => steps.split(' ').map(Number)));
    assert.ok(Number(still) < holds.length && holds.length <= 8, id);
    for (const step of used) assert.ok(step < holds.length, id);
    const average = holds.reduce((a, b) => a + b) / holds.length / 10;
    assert.ok(average >= 2.5, `${id}: a change every ${average} s`);
  }
});

test('httpcodes: the codes have their official names', () => {
  const shown = all('httpcodes', /class="big-text">(\d+)<\/div><div class="code-name">([^<]+)/g);
  assert.equal(shown.length, 6);
  for (const [code, name] of shown) assert.equal(name, http.STATUS_CODES[code]);
});

test('Text Diff: removed, added and the same', () => {
  const lines = all('text-diff', /<div(?: class="(?:removed|added)" data-on="[\d ]+")?>([^<]+)<\/div>/g).flat();
  const raw = [...demo('text-diff').matchAll(/<div(?: class="(removed|added)"[^>]*)?>([^<]+)<\/div>/g)];
  assert.equal(raw.length, lines.length);
  const side = (without) => raw.filter(([, kind]) => kind !== without).map(([, , line]) => line.slice(2));
  const [before, after] = [side('added'), side('removed')];
  for (const [, kind, line] of raw) assert.equal(line.slice(0, 2), { removed: '- ', added: '+ ' }[kind] ?? '  ');
  // Lines without a mark are in both, those with one only on their side.
  assert.deepEqual(before.filter((line) => after.includes(line)), raw.filter(([, kind]) => !kind).map(([, , line]) => line.slice(2)));
  assert.equal(before.length, after.length);
});

test('RegexLab: the marked texts are the matches', () => {
  const [, source, flags] = demo('regexlab').match(/class="soft">\/(.+)\/(\w+)<\/div>/);
  const states = [...demo('regexlab').matchAll(/<div data-on="\d">(.*?)<div class="soft">(.*?)<\/div><\/div>/g)];
  assert.equal(states.length, 3);
  const plain = text(states[0][1].replaceAll('</div>', '\n'));
  const matches = plain.match(new RegExp(source, flags));
  const marked = (state) => [...state[1].matchAll(/<b class="hit">(.*?)<\/b>/g)].map(([, match]) => match);
  for (const state of states) assert.equal(text(state[1].replaceAll('</div>', '\n')), plain);
  assert.deepEqual(states.map(marked), [[matches[0]], [matches[1]], matches]);
  assert.deepEqual(states.map(([, , says]) => says), ['match 1 of 2', 'match 2 of 2', `${matches.length} matches`]);
});

test('JSON Prettify: the same data, as it is formatted with 2 spaces', () => {
  const [[before], [after]] = all('json-prettify', /<div data-on="\d">([^<]+)<\/div>/g);
  assert.equal(after, JSON.stringify(JSON.parse(before), null, 2));
  assert.equal(before, JSON.stringify(JSON.parse(after)));
});

test('JWT Decoder: a real token, with what is in it and a valid signature', () => {
  const states = all('jwt-decode', /class="token">(.*?)<\/div><div class="says">(.*?)<\/div>/g);
  const marked = [...demo('jwt-decode').matchAll(/<b class="hit">(.*?)<\/b>/g)].map(([, part]) => part);
  const [token] = states[0];
  const parts = token.split('.');
  assert.ok(states.every(([each]) => each === token));
  assert.deepEqual(marked, parts);
  const inside = (part) => JSON.parse(Buffer.from(part, 'base64url').toString('utf8'));
  assert.deepEqual(JSON.parse(states[0][1]), inside(parts[0]));
  assert.deepEqual(JSON.parse(states[1][1]), inside(parts[1]));
  assert.equal(inside(parts[0]).alg, 'HS256');
  const signature = crypto.createHmac('sha256', 'home-page-demo-secret-1234567890').update(`${parts[0]}.${parts[1]}`).digest('base64url');
  assert.equal(parts[2], signature);
  assert.equal(states[2][1], 'signature: valid ✓');
});

test('Unit Converter: exact conversions, with 6 digits', () => {
  // From the definitions: an inch is 0.0254 m, a pound 0.45359237 kg.
  const mile = 0.0254 * 12 * 5280;
  const rules = {
    'km → mi': (x) => (x * 1000) / mile,
    'km/h → mph': (x) => (x * 1000) / mile,
    '°F → °C': (x) => ((x - 32) * 5) / 9,
    'kg → lb': (x) => x / 0.45359237,
  };
  const shown = all('unit-converter', /class="from">(.*?) =<\/div><div class="to">(.*?)<\/div>/g);
  assert.equal(shown.length, 4);
  for (const [from, to] of shown) {
    const [[value, unit], [result, other]] = [from.split(' '), to.split(' ')];
    assert.equal(result, rules[`${unit} → ${other}`](Number(value)).toPrecision(6), from);
  }
});

test('Password Generator: passwords it can make, with their real strength', () => {
  const symbols = '!@#$%^&*-_+=?'; // What the tool starts with.
  const sizes = [26, 26, 10, symbols.length];
  // All passwords of a length that have every kind of character: all, minus those
  // that lack one kind, plus those that lack two, and so on.
  const bits = (length) => {
    let count = 0;
    for (let without = 0; without < 16; without++) {
      const left = sizes.reduce((sum, size, i) => sum + (without & (1 << i) ? 0 : size), 0);
      const sign = [0, 1, 2, 3].filter((i) => without & (1 << i)).length % 2 ? -1 : 1;
      count += sign * left ** length;
    }
    return Math.log2(count);
  };
  const level = (value) => [[28, 'Very weak'], [40, 'Weak'], [60, 'Fair'], [80, 'Good'], [100, 'Strong'], [Infinity, 'Excellent']].find(([max]) => value < max)[1];
  const passwords = all('password-generator', /class="password" data-on="\d">([^<]+)</g).flat();
  const words = all('password-generator', /class="strength" data-on="\d">([^<]+)</g).flat();
  assert.equal(passwords.length, 3);
  passwords.forEach((password, i) => {
    assert.ok(password.length >= 8 && password.length <= 64);
    for (const kind of [/[A-Z]/, /[a-z]/, /\d/, /[!@#$%^&*\-_+=?]/]) assert.match(password, kind);
    assert.match(password, /^[A-Za-z\d!@#$%^&*\-_+=?]+$/);
    assert.equal(words[i], level(bits(password.length)), password);
  });
  // The bar: the part of the bits of the longest.
  const css = read('assets/css/style.css');
  const bars = [...css.matchAll(/\[data-step="\d"\] \.bar i \{\s*transform: scaleX\(([\d.]+)\)/g)].map(([, value]) => Number(value));
  assert.deepEqual(bars, passwords.slice(0, 2).map(({ length }) => Number((bits(length) / bits(passwords[2].length)).toFixed(2))));
});

test('Quick QR: the code holds the address of Quick QR', () => {
  const size = 29;
  const grid = Array.from({ length: size }, () => Array(size).fill(false));
  const paths = [...demo('quick-qr').matchAll(/<path data-on="[^"]*" d="([^"]+)"/g)].map(([, d]) => d);
  for (const [, x, y, length] of paths.join('').matchAll(/M(\d+) (\d+)\.5h(\d+)/g)) {
    for (let i = 0; i < Number(length); i++) {
      assert.equal(grid[y][Number(x) + i], false, 'drawn once');
      grid[y][Number(x) + i] = true;
    }
  }
  const address = readQr(grid);
  assert.equal(address, 'https://xitas.github.io/quick-qr/');
  assert.equal(address, Tools.list.find(({ id }) => id === 'quick-qr').address);
});

test('PixelStudio: the frame is 16:9, and the formats are ones that Convert saves', () => {
  const labels = all('pixelstudio', /<span data-on="[\d ]+">([^<]+)<\/span>/g).flat();
  assert.deepEqual(labels, ['lake.jpg → lake.webp', 'Compress: before | after', 'Crop 16:9', 'Location: found', 'Location: removed ✓']);
  const css = read('assets/css/style.css');
  const [, width] = css.match(/--width: calc\(var\(--size\) \* ([\d.]+)cqh\)/);
  const [, height] = css.match(/--height: calc\(var\(--size\) \* ([\d.]+)cqh\)/);
  assert.ok(Math.abs(width / height - 16 / 9) < 0.0001);
});

// The end points stay where they are, as skewing and scaling the y axis keeps the
// x axis, and the ends of the curve are on it. The handle and both lines to it
// belong to the same curve, as they are in the same group.
test('SVGStudio: the curve belongs to its handle', () => {
  const markup = demo('svgstudio');
  const [, dx, dy, end] = markup.match(/class="stroke" d="M0 0Q(-?\d+)(-\d+) ([\d.]+) 0"/);
  assert.ok(markup.includes(`class="arm" d="M0 0L${dx}${dy} ${end} 0"`) && markup.includes(`class="handle" d="M${dx}${dy}h.01"`));
  const [, x, y, turn] = markup.match(/translate\((\d+) (\d+)\) rotate\((-?[\d.]+)\)/).map(Number);
  const angle = (turn * Math.PI) / 180;
  assert.ok(Math.hypot(x + end * Math.cos(angle) - 290, y + end * Math.sin(angle) - 40) < 0.05, 'ends at the other square');
  for (const [, rule] of read('assets/css/style.css').matchAll(/\.bend \{\s*transform: ([^;]+);/g)) assert.match(rule, /^skewX\(-?\d+deg\) scaleY\(-?[\d.]+\)$/);
});

test('Favicon Maker: up to 3 characters, in 64, 32 and 16 pixels', () => {
  const designs = [...demo('favicon-maker').matchAll(/class="icons[^"]*" data-on="\d">(.*?)<\/div>/g)].map(([, spans]) => [...spans.matchAll(/<span>([^<]+)<\/span>/g)].map(([, each]) => each));
  assert.equal(designs.length, 4);
  for (const design of designs) assert.ok(design.length === 3 && new Set(design).size === 1 && design[0].length <= 3);
});
