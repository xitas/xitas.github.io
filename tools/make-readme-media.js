'use strict';

// Takes the pictures of the README and the social preview in Playwright's Chromium:
//
//   media/home-light.png, media/home-dark.png     the home page on a wide screen
//   media/search-light.png, media/search-dark.png   what "gps" finds
//   media/phone-light.png, media/phone-dark.png   the page on a phone
//   media/demo.gif             the examples and demos, then a search with a mistake
//   media/social-preview.png   what a shared link shows; it is also uploaded in the
//                              settings of the repository
//
// The pictures stand still: reduced motion. The pages never load them.
// Usage: npm run media
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('@playwright/test');
const gif = require('./gif.js');
const { DARK } = require('./make-icons.js');
const png = require('./png.js');
const { createServer, listen } = require('./serve.js');
const { loadScripts } = require('../tests/unit/helpers.js');

const ROOT = path.join(__dirname, '..');
const OUTPUT = path.join(ROOT, 'media');
const START = Date.UTC(2027, 0, 1);
const PICTURES = {
  home: { options: { viewport: { width: 1280, height: 860 }, deviceScaleFactor: 1.5 } },
  search: { query: 'gps', options: { viewport: { width: 1280, height: 380 }, deviceScaleFactor: 1.5 } },
  phone: { options: { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true } },
};

function save(name, bytes, note = '') {
  fs.writeFileSync(path.join(OUTPUT, name), bytes);
  console.log(`media/${name}: ${Math.round(bytes.length / 1024)} KB${note}`);
}

async function openPage(browser, url, options, script) {
  const context = await browser.newContext({ reducedMotion: 'reduce', locale: 'en-US', ...options });
  if (script) await context.addInitScript(script);
  const page = await context.newPage();
  // Time passes only when the script says so.
  await page.clock.install({ time: START });
  await page.clock.pauseAt(START + 1000);
  await page.goto(url);
  return page;
}

async function savePicture(browser, url, name, colorScheme) {
  const { query, options } = PICTURES[name];
  const page = await openPage(browser, url, { ...options, colorScheme });
  await page.locator('html[data-ready]').waitFor();
  if (query) await page.getByRole('combobox').fill(query);
  save(`${name}-${colorScheme}.png`, await page.screenshot());
  await page.context().close();
}

// Screenshots don't show the real pointer.
function addPointer() {
  addEventListener('DOMContentLoaded', () => {
    const make = (name, attributes) => {
      const node = document.createElementNS('http://www.w3.org/2000/svg', name);
      for (const [key, value] of Object.entries(attributes)) node.setAttribute(key, value);
      return node;
    };
    const pointer = make('svg', { width: 22, height: 30, viewBox: '0 0 22 30' });
    pointer.append(make('path', { d: 'M2 2v22l6-6 4 9 4-2-4-9h8z', fill: '#1f1f1f', stroke: '#fafafa', 'stroke-width': 2, 'stroke-linejoin': 'round' }));
    pointer.style.cssText = 'position:fixed;left:-40px;top:-40px;z-index:99;pointer-events:none';
    document.body.append(pointer);
    addEventListener(
      'mousemove',
      ({ clientX, clientY }) => {
        pointer.style.left = `${clientX - 2}px`;
        pointer.style.top = `${clientY - 2}px`;
      },
      true,
    );
  });
}

async function saveDemo(browser, url) {
  const page = await openPage(browser, url, { viewport: { width: 960, height: 600 }, colorScheme: 'light', reducedMotion: 'no-preference' }, addPointer);
  await page.locator('html[data-ready]').waitFor();
  const frames = [];
  // A frame, and then the transitions move on by the time that it is shown.
  const shoot = async (delay) => {
    frames.push({ pixels: png.decode(await page.screenshot()), delay });
    await page.evaluate((time) => {
      for (const each of document.getAnimations()) {
        each.pause();
        const next = (each.currentTime ?? 0) + time;
        if (next >= each.effect.getComputedTiming().endTime) each.finish();
        else each.currentTime = next;
      }
    }, delay);
  };
  // What moves by itself, at the speed of the clock on the page.
  const film = async (ms, every = 200) => {
    for (let passed = 0; passed < ms; passed += every) {
      await page.clock.runFor(every);
      await shoot(every);
    }
  };
  let at = { x: 420, y: 470 };
  const moveTo = async (next) => {
    const from = at;
    at = next;
    for (let i = 1; i <= 6; i++) {
      await page.mouse.move(from.x + ((at.x - from.x) * i) / 6, from.y + ((at.y - from.y) * i) / 6);
      await shoot(50);
    }
  };
  const type = async (text, after) => {
    for (const letter of text) {
      await page.keyboard.type(letter);
      await shoot(100);
    }
    await shoot(after);
  };

  await page.mouse.move(at.x, at.y);
  await shoot(1000);
  await film(7200);
  const field = await page.getByRole('combobox').boundingBox();
  await moveTo({ x: field.x + 120, y: field.y + field.height / 2 });
  await page.mouse.click(at.x, at.y);
  await shoot(500);
  await type('gps', 1500);
  await page.keyboard.press('Escape');
  await shoot(300);
  await type('strong pasword', 1700);
  await page.keyboard.press('ArrowDown');
  await shoot(500);
  await page.keyboard.press('ArrowDown');
  await shoot(1500);
  // Down the page, past the demos.
  await moveTo({ x: 300, y: 470 });
  for (let i = 0; i < 12; i++) {
    await page.evaluate(() => window.scrollBy(0, 90));
    await shoot(60);
  }
  await shoot(2200);
  await page.context().close();
  save('demo.gif', gif.encode(frames), `, ${frames.length} frames`);
}

async function saveSocial(browser) {
  const { Tools } = loadScripts(['Tools']);
  const page = await browser.newPage({ viewport: { width: 1280, height: 640 } });
  const icon = ({ grid, shapes }) => `<svg viewBox="0 0 ${grid} ${grid}"><rect class="tile" width="${grid}" height="${grid}" rx="${grid / 4}"/>${shapes}</svg>`;
  await page.setContent(`<!DOCTYPE html><meta charset="utf-8"><style>
    body { margin: 0; width: 1280px; height: 640px; box-sizing: border-box; padding: 0 88px; display: flex; flex-direction: column;
      justify-content: center; background: #1c1c1c; color: #e8e8e8; font-family: "Segoe UI", system-ui, sans-serif; }
    b { font: 700 34px "Cascadia Mono", Consolas, monospace; }
    h1 { margin: 22px 0 44px; font-size: 76px; line-height: 1.08; letter-spacing: -2px; }
    ul { display: grid; grid-template-columns: repeat(4, auto); justify-content: space-between; gap: 24px 28px; margin: 0; padding: 0; list-style: none; }
    li { display: flex; align-items: center; gap: 14px; font-size: 25px; white-space: nowrap; }
    svg { width: 46px; height: 46px; fill: ${DARK.lines}; }
    .tile { fill: ${DARK.square}; }
    .line, .ring { fill: none; stroke: ${DARK.lines}; stroke-linecap: round; stroke-linejoin: round; }
  </style><body>
    <b>~/xitas</b>
    <h1>Developer tools that<br>stay in your browser.</h1>
    <ul>${Tools.list.map((tool) => `<li>${icon(tool.icon)}${tool.name}</li>`).join('')}</ul>
  </body>`);
  save('social-preview.png', await page.screenshot());
  await page.close();
}

async function main() {
  fs.mkdirSync(OUTPUT, { recursive: true });
  const server = createServer();
  const url = await listen(server);
  const browser = await chromium.launch({ args: ['--force-color-profile=srgb'] });
  try {
    const pictures = Object.keys(PICTURES).flatMap((name) => ['light', 'dark'].map((theme) => savePicture(browser, url, name, theme)));
    await Promise.all([saveDemo(browser, url), saveSocial(browser), ...pictures]);
  } finally {
    await browser.close();
    server.close();
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
