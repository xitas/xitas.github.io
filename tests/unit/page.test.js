'use strict';

// Checks of the pages and their scripts as text.
const test = require('node:test');
const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const { ROOT, read } = require('./helpers.js');

const PAGES = ['index.html', '404.html'];
const scripts = fs.readdirSync(path.join(ROOT, 'assets', 'js')).map((name) => `assets/js/${name}`);
const loaded = (html) => [...html.matchAll(/<script (?:defer )?src="([^"]+)"><\/script>/g)].map(([, address]) => address.replace(/^\//, ''));

// A service worker here could control every app below this address, and a manifest
// would make it installable on top of them.
test('there is no service worker and no manifest', () => {
  const files = execFileSync('git', ['ls-files', '--cached', '--others', '--exclude-standard'], { cwd: ROOT, encoding: 'utf8' }).split('\n').filter((name) => name && fs.existsSync(path.join(ROOT, name)));
  assert.ok(files.length > 10);
  assert.deepEqual(files.filter((name) => /(?:^|\/)(?:sw|service-?worker)[\w-]*\.m?js$|\.webmanifest$|(?:^|\/)manifest\.json$/i.test(name)), []);
  for (const name of [...scripts, ...PAGES]) assert.doesNotMatch(read(name), /service-?worker|rel="?manifest|caches\.|SharedWorker|new Worker/i, name);
  for (const name of PAGES) for (const rule of ['worker-src', 'manifest-src']) assert.ok(read(name).includes(`${rule} 'none'`), `${name}: ${rule}`);
});

test('the policy allows only files of this address', () => {
  for (const name of PAGES) {
    const [, policy] = read(name).match(/http-equiv="Content-Security-Policy" content="([^"]+)"/);
    const rules = Object.fromEntries(policy.split('; ').map((rule) => [rule.split(' ')[0], rule.split(' ').slice(1).join(' ')]));
    assert.equal(rules['default-src'], "'none'");
    for (const [rule, value] of Object.entries(rules)) assert.equal(value, ['script-src', 'style-src', 'img-src'].includes(rule) ? "'self'" : "'none'", rule);
    for (const rule of ['connect-src', 'form-action', 'object-src', 'base-uri', 'frame-src']) assert.ok(rules[rule], rule);
  }
});

// Ways to turn text into markup or code.
const UNSAFE = /\b(?:innerHTML|outerHTML|insertAdjacentHTML|setHTML|setHTMLUnsafe|parseHTML|parseHTMLUnsafe|insertHTML|createContextualFragment|DOMParser|srcdoc)\b|\bdocument\.write|\bjavascript:|\b(?:eval|import)\s*\(|\bsetAttribute\(\s*['"`]on|\bFunction\s*\(|\b(?:setTimeout|setInterval)\s*\(\s*['"`]/;

test('no script turns text into markup or code, or asks the network', () => {
  for (const name of scripts) {
    assert.doesNotMatch(read(name), UNSAFE, name);
    assert.doesNotMatch(read(name), /\b(?:fetch|XMLHttpRequest|WebSocket|EventSource|sendBeacon)\b/, name);
  }
  for (const bad of ['a.innerHTML = b', 'new Function(a)', "setTimeout('a')", 'import(a)']) assert.match(bad, UNSAFE);
});

test('the pages have no inline handlers, scripts or styles', () => {
  for (const name of PAGES) assert.doesNotMatch(read(name), /\s(?:on[a-z]+|style)="|<style|<script(?![^>]*src=)/i, name);
});

// Only settings.js knows the storage, and it only ever adds its own keys.
test('only settings.js touches the storage, and only under home.', () => {
  for (const name of scripts) {
    const uses = read(name).match(/localStorage|sessionStorage|indexedDB|document\.cookie/g) ?? [];
    assert.equal(uses.length, name.endsWith('/settings.js') ? 2 + 1 : 0, name); // The comment has one.
  }
  const settings = read('assets/js/settings.js');
  assert.match(settings, /const PREFIX = 'home\.';/);
  assert.match(settings, /localStorage\.getItem\(PREFIX \+ key\)/);
  assert.match(settings, /localStorage\.setItem\(PREFIX \+ key, /);
  assert.doesNotMatch(settings, /removeItem|\.clear\(\)|localStorage\.(?:key|length)|localStorage\[/);
});

test('every file that the pages load is there, and every script is loaded once', () => {
  for (const name of PAGES) {
    const html = read(name);
    for (const [, address] of html.matchAll(/<(?:link rel="(?:icon|stylesheet|apple-touch-icon)"|script)[^>]*(?:src|href)="([^"]+)"/g)) assert.ok(fs.existsSync(path.join(ROOT, address)), address);
    assert.equal(new Set(loaded(html)).size, loaded(html).length);
  }
  const [home, notFound] = PAGES.map((name) => loaded(read(name)));
  const own = scripts.filter((name) => !home.includes(name));
  assert.ok(own.every((name) => name === 'assets/js/not-found.js'));
  assert.deepEqual(notFound.filter((name) => !own.includes(name)), home, 'the page for wrong addresses has the same ones');
  // Asked for at once: whatever is not deferred is preloaded.
  for (const html of PAGES.map(read)) {
    const preloaded = [...html.matchAll(/<link rel="preload" as="script" href="([^"]+)">/g)].map(([, address]) => address);
    assert.deepEqual([...html.matchAll(/<script src="([^"]+)">/g)].map(([, address]) => address), preloaded);
  }
  assert.doesNotMatch(read('assets/css/style.css') + read('assets/css/tokens.css'), /url\(|@import/);
});

test('404.html works at any depth: its paths start with /', () => {
  const addresses = [...read('404.html').matchAll(/\s(?:src|href)="([^"]*)"/g)].map(([, address]) => address);
  assert.ok(addresses.length > 15);
  for (const address of addresses) assert.match(address, /^(?:\/(?!\/)|https:\/\/(?:xitas\.github\.io|github\.com)\/|#main$)/, address);
  assert.match(read('404.html'), /<meta name="robots" content="noindex">/);
});

test('both pages have the same header, command line and footer', () => {
  const part = (html, from, to) => html.slice(html.indexOf(from), html.indexOf(to)).replaceAll('\r\n', '\n').replace('href="./"', 'href="/"');
  const [home, notFound] = PAGES.map(read);
  for (const [from, to] of [['<header', '</header>'], ['<div class="command"', '<!-- /results -->'], ['<footer', '</body>']]) {
    assert.ok(part(home, from, to).length > 100);
    assert.equal(part(notFound, from, to), part(home, from, to), from);
  }
});

test('only transform and opacity move', () => {
  const css = read('assets/css/style.css');
  const values = [...css.matchAll(/transition: ([^;]+);/g)].map(([, value]) => value);
  assert.ok(values.length > 5);
  for (const value of values) assert.match(value, /^(?:none(?: !important)?|(?:transform|opacity) [\d.]+s(?:, opacity [\d.]+s)?)$/);
  assert.doesNotMatch(css, /@keyframes|animation|will-change|scroll-behavior/);
});

test('the pages say that the tools work offline, not this page', () => {
  assert.ok(read('index.html').includes('the tools work offline'));
  assert.doesNotMatch(read('index.html'), /everything works offline/i);
});
