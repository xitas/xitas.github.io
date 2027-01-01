'use strict';

// Opens every address that the page links to once, and says which ones don't work.
// It asks the real site, so it is run by hand only: never in the tests or in CI.
// The part after the # is never sent; whether a tool knows it is for its own tests.
// Usage: npm run check-links
const { loadScripts } = require('../tests/unit/helpers.js');

const TIMEOUT_MS = 20_000;

async function check(address) {
  try {
    const response = await fetch(address, { signal: AbortSignal.timeout(TIMEOUT_MS) });
    await response.arrayBuffer();
    return { ok: response.ok && response.url === address, says: response.url === address ? String(response.status) : `${response.status}, leads to ${response.url}` };
  } catch (error) {
    return { ok: false, says: error.cause?.code ?? error.message };
  }
}

async function main() {
  const { Tools } = loadScripts(['Tools']);
  for (const { address } of Tools.list) {
    const { ok, says } = await check(address);
    console.log(`${ok ? 'ok    ' : 'FAILED'} ${address} (${says})`);
    if (!ok) process.exitCode = 1;
  }
}

main();
