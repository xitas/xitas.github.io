'use strict';

const { defineConfig } = require('@playwright/test');
const { DEFAULT_PORT } = require('./tools/serve.js');

// Leaves "npm run serve" free to keep running. With PORT, suites can run side by side.
const port = Number(process.env.PORT ?? DEFAULT_PORT + 1);
const url = `http://127.0.0.1:${port}/`;

// These run on their own: the main paths in WebKit, and axe in Chromium.
const SEPARATE = /(smoke|a11y)\.spec\.js$/;

module.exports = defineConfig({
  testDir: 'tests/browser',
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  timeout: 30_000,
  reporter: 'list',
  use: { baseURL: url, viewport: { width: 1280, height: 800 }, trace: 'retain-on-failure', actionTimeout: 10_000 },
  projects: [
    { name: 'chromium', testIgnore: SEPARATE, use: { browserName: 'chromium' } },
    { name: 'firefox', testIgnore: SEPARATE, use: { browserName: 'firefox' } },
    { name: 'webkit', testMatch: 'smoke.spec.js', use: { browserName: 'webkit' } },
    { name: 'a11y', testMatch: 'a11y.spec.js', use: { browserName: 'chromium' } },
  ],
  webServer: { command: `node tools/serve.js ${port}`, url, reuseExistingServer: false },
});
