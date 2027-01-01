'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { loadScripts } = require('./helpers.js');

const { Tools, Search } = loadScripts(['Tools', 'Search']);
const first = (text) => Search.find(text)[0]?.label ?? null;

// What people type, and what has to come first.
const INPUTS = [
  ['make a photo smaller', 'PixelStudio · Compress'],
  ['compress jpg', 'PixelStudio · Compress'],
  ['compressing images', 'PixelStudio · Compress'],
  ['webp', 'PixelStudio · Convert'],
  ['png to webp', 'PixelStudio · Convert'],
  ['crop', 'PixelStudio · Resize & Crop'],
  ['resize picture', 'PixelStudio · Resize & Crop'],
  ['gps', 'PixelStudio · Inspect'],
  ['PixelPeek', 'PixelStudio · Inspect'],
  ['pixel peek', 'PixelStudio · Inspect'],
  ['EXIF', 'PixelStudio · Inspect'],
  ['metadata', 'PixelStudio · Inspect'],
  ['remove the location', 'PixelStudio · Inspect'],
  ['svg', 'SVGStudio'],
  ['favicon', 'Favicon Maker'],
  ['icon for my website', 'Favicon Maker'],
  ['404', 'httpcodes'],
  ['which http code', 'httpcodes · Questions'],
  ['compare two texts', 'Text Diff'],
  ['dif', 'Text Diff'],
  ['compare pdf', 'Text Diff'],
  ['regex', 'RegexLab'],
  ['regualr expression', 'RegexLab'],
  ['jsno', 'JSON Prettify'],
  ['json to csv', 'JSON Prettify'],
  ['jwt', 'JWT Decoder'],
  ['decode tokn', 'JWT Decoder'],
  ['km to miles', 'Unit Converter'],
  ['fahrenhiet', 'Unit Converter'],
  ['strong pasword', 'Password Generator'],
  ['pin', 'Password Generator'],
  ['qr', 'Quick QR'],
  ['wi-fi', 'Quick QR'],
  ['scan qr code', 'Quick QR'],
];

test(`finds the right tool for ${INPUTS.length} typical inputs`, () => {
  assert.ok(INPUTS.length >= 30);
  for (const [text, label] of INPUTS) assert.equal(first(text), label, text);
});

test('PixelPeek, EXIF and metadata find only Inspect', () => {
  for (const text of ['pixelpeek', 'exif', 'metadata']) assert.deepEqual([...new Set(Search.find(text).map(({ address }) => address))], ['https://xitas.github.io/pixelstudio/#inspect'], text);
});

test('finds every tool by its name, and every task by its text', () => {
  for (const tool of Tools.list) assert.equal(Search.find(tool.name)[0].tool.id, tool.id, tool.name);
  for (const task of Tools.tasks) assert.equal(Search.find(task.text)[0].text, task.text, task.text);
});

test('finds nothing for other words, and does not fail on odd ones', () => {
  for (const text of ['', '   ', 'zzzz', 'weather', 'bitcoin', '???', '\\', '(', '🦊', 'ق']) assert.deepEqual(Search.find(text), [], text);
  assert.ok(Array.isArray(Search.find('a'.repeat(100))));
});

test('an address that resembles a tool leads to it', () => {
  for (const [address, label] of [
    ['/pixelstduio/', 'PixelStudio'],
    ['/PixelStudio/', 'PixelStudio'],
    ['/pixel-studio', 'PixelStudio'],
    ['/http-codes/', 'httpcodes'],
    ['/httpcode/404', 'httpcodes'],
    ['/textdiff/index.html', 'Text Diff'],
    ['/regex-lab/', 'RegexLab'],
    ['/jwt-decoder/', 'JWT Decoder'],
    ['/quickqr', 'Quick QR'],
    ['/favicon/', 'Favicon Maker'],
    ['/apps/unitconverter/x', 'Unit Converter'],
    ['/pixelpeek/', 'PixelStudio · Inspect'],
  ]) {
    const found = Search.suggest(address);
    assert.equal(found?.tool.name === label ? label : found?.label, label, address);
  }
  for (const address of ['/', '/blog/', '/test/', '/about.html', '/%zz/', '/a/', '/wp-login.php', `/${'x'.repeat(500)}/`]) assert.equal(Search.suggest(address), null, address);
});
