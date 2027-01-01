'use strict';

// Measures the first load, the time until the command line can be used, whether
// anything jumps, and the processor time with and without motion, in Playwright's
// Chromium.
// Usage: npm run perf
const { chromium } = require('@playwright/test');
const { createServer, listen } = require('./serve.js');

const LOADS = 5;
const WATCH_MS = 8000;
// The "Slow 4G" setting of Chromium's developer tools.
const SLOW_4G = { offline: false, latency: 562.5, downloadThroughput: 180_000, uploadThroughput: 84_375 };
const SLOWDOWN = 4;
const VIEW = { viewport: { width: 1280, height: 800 } };

const middle = (list) => list.toSorted((a, b) => a - b)[Math.floor(list.length / 2)];

async function visit(browser, url, slow) {
  const context = await browser.newContext(VIEW);
  const page = await context.newPage();
  const devtools = await context.newCDPSession(page);
  await devtools.send('Network.enable');
  let bytes = 0;
  let requests = 0;
  devtools.on('Network.loadingFinished', ({ encodedDataLength }) => {
    bytes += encodedDataLength;
    requests++;
  });
  if (slow) {
    await devtools.send('Network.emulateNetworkConditions', SLOW_4G);
    await devtools.send('Emulation.setCPUThrottlingRate', { rate: SLOWDOWN });
  }
  await page.addInitScript(() => {
    window.jumps = 0;
    new PerformanceObserver((list) => list.getEntries().forEach(({ value }) => (window.jumps += value))).observe({ type: 'layout-shift', buffered: true });
  });
  await page.goto(url, { waitUntil: 'commit' });
  const usable = await (await page.waitForFunction(() => document.documentElement?.dataset.ready && performance.now())).jsonValue();
  await page.waitForLoadState('networkidle');
  const painted = await page.evaluate(() => performance.getEntriesByName('first-contentful-paint')[0]?.startTime);
  const jumps = await page.evaluate(() => window.jumps);
  await context.close();
  return { usable, painted, bytes, requests, jumps };
}

// The part of one processor that the page needs while nobody touches it.
async function idle(browser, url, { paused, top }) {
  const context = await browser.newContext(VIEW);
  await context.addInitScript((value) => localStorage.setItem('home.motion', value), paused ? '"off"' : '"on"');
  const page = await context.newPage();
  await page.goto(url);
  await page.locator('html[data-ready]').waitFor();
  await page.evaluate((y) => window.scrollTo(0, y), top);
  const devtools = await context.newCDPSession(page);
  await devtools.send('Performance.enable');
  const busy = async () => (await devtools.send('Performance.getMetrics')).metrics.find(({ name }) => name === 'TaskDuration').value;
  await page.waitForTimeout(1000);
  const before = await busy();
  await page.waitForTimeout(WATCH_MS);
  const part = (((await busy()) - before) / (WATCH_MS / 1000)) * 100;
  await context.close();
  return part;
}

async function main() {
  const server = createServer(undefined, { likePages: true });
  const url = await listen(server);
  const browser = await chromium.launch();
  try {
    for (const slow of [false, true]) {
      const visits = [];
      for (let i = 0; i < LOADS; i++) visits.push(await visit(browser, url, slow));
      if (!slow) console.log(`First load: ${(visits[0].bytes / 1000).toFixed(1)} KB compressed, ${visits[0].requests} files`);
      const seconds = (key) => (middle(visits.map((each) => each[key])) / 1000).toFixed(2);
      console.log(`${slow ? `Slow 4G, ${SLOWDOWN} times slower processor` : 'This computer'}: first paint ${seconds('painted')} s, usable ${seconds('usable')} s, layout shift ${Math.max(...visits.map(({ jumps }) => jumps)).toFixed(4)}`);
    }
    // Side by side: the time counted is that of each page alone.
    const places = [['top of the page', 0], ['middle of the page', 850]];
    const lines = await Promise.all(
      places.map(async ([name, top]) => {
        const [still, moving] = await Promise.all([true, false].map((paused) => idle(browser, url, { paused, top })));
        return `Processor, ${name}: ${still.toFixed(2)}% paused, ${moving.toFixed(2)}% with motion`;
      }),
    );
    console.log(lines.join('\n'));
  } finally {
    await browser.close();
    server.close();
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
