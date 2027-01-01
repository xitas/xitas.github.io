'use strict';

// Saves each screen in both themes at desktop and phone size to screenshots/.
// Usage: npm run screenshots
const path = require('node:path');
const { chromium } = require('@playwright/test');
const { createServer, listen } = require('./serve.js');

const OUTPUT = path.join(__dirname, '..', 'screenshots');
const SIZES = {
  desktop: { viewport: { width: 1280, height: 800 } },
  phone: { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true },
  small: { viewport: { width: 320, height: 568 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true },
};

const SCREENS = {
  home: { path: '', fullPage: true },
  search: { path: '', query: 'gps' },
  nothing: { path: '', query: 'zzzz' },
  menu: { path: '', menu: true },
  'not-found': { path: 'pixelstduio/' },
};

async function main() {
  const server = createServer();
  const url = await listen(server);
  let browser;
  try {
    browser = await chromium.launch();
    await Promise.all(
      Object.entries(SIZES).flatMap(([size, options]) =>
        ['light', 'dark'].map(async (colorScheme) => {
          const page = await browser.newPage({ ...options, colorScheme, reducedMotion: 'reduce' });
          for (const [name, screen] of Object.entries(SCREENS)) {
            await page.goto(url + screen.path);
            await page.locator('html[data-ready]').waitFor();
            if (screen.query) await page.getByRole('combobox').fill(screen.query);
            if (screen.menu) await page.getByRole('button', { name: 'Menu' }).click();
            const file = path.join(OUTPUT, `${name}-${size}-${colorScheme}.png`);
            await page.screenshot({ path: file, fullPage: screen.fullPage });
            console.log(file);
          }
          await page.close();
        }),
      ),
    );
  } finally {
    await browser?.close();
    server.close();
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
