#!/usr/bin/env bash
set -euo pipefail

PROJECT_DIR="$(/usr/bin/time -p realpath "$(dirname "${BASH_SOURCE[0]}")")"
: "${CAPTURE_URL:?Set CAPTURE_URL to the exact preview URL}"
: "${CAPTURE_DIR:?Set CAPTURE_DIR to the evidence output directory}"

/usr/bin/time -p mkdir -p "$CAPTURE_DIR"
/usr/bin/time -p node --input-type=module - "$CAPTURE_URL" "$CAPTURE_DIR" <<'NODE'
import { createRequire } from 'node:module';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { readFileSync } from 'node:fs';

const runtime = join(homedir(), '.local/share/omgithub-playwright');
const require = createRequire(join(runtime, 'package.json'));
let chromium, config;
try {
  ({ chromium } = require('playwright'));
  config = JSON.parse(readFileSync(join(runtime, process.platform === 'darwin' ? 'metal.json' : 'linux.json'), 'utf8'));
  if (process.platform === 'linux') process.env.DISPLAY ||= `:${readFileSync(join(runtime, 'display'), 'utf8').trim()}`;
} catch (error) {
  console.error(`Browser setup unavailable: ${error.message}`);
  process.exit(75);
}

const url = process.argv[2];
const output = process.argv[3];
try {
  new URL(url);
} catch {
  console.error(`Invalid CAPTURE_URL: ${url}`);
  process.exit(1);
}
const transient = error => Object.assign(error, { exitCode: 75 });
let browser;
let exitCode = 0;
try {
  try {
    browser = await chromium.launch({ ...config.browser.launchOptions, timeout: 30000 });
  } catch (error) {
    throw transient(error);
  }
  for (const [name, width, height] of [['desktop', 1440, 900], ['mobile', 390, 844]]) {
    let page;
    try {
      page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1 });
      page.setDefaultTimeout(45000);
      const pageErrors = [];
      page.on('pageerror', error => pageErrors.push(error.message));
      let response;
      try {
        response = await page.goto(url, { waitUntil: 'load', timeout: 60000 });
      } catch (error) {
        throw transient(error);
      }
      if (!response) throw transient(new Error(`No document response from ${url}`));
      if (!response.ok()) {
        const status = response.status();
        throw Object.assign(new Error(`Preview returned HTTP ${status}: ${url}`), {
          exitCode: status === 408 || status === 429 || status >= 500 ? 75 : 1
        });
      }
      try {
        await page.locator('.scene canvas').waitFor({ state: 'visible', timeout: 45000 });
        await page.locator('.chat').waitFor({ state: 'visible', timeout: 10000 });
        await page.locator('.actions button').first().waitFor({ state: 'visible', timeout: 10000 });
        await page.evaluate(() => document.fonts.ready);
        await page.waitForFunction(() => {
          const canvas = document.querySelector('.scene canvas');
          const box = canvas?.getBoundingClientRect();
          return !!canvas && !!box && box.width > 100 && box.height > 100 && document.body.innerText.includes('NOVA');
        }, undefined, { timeout: 15000 });
      } catch (error) {
        throw Object.assign(new Error(`App did not render correctly in ${name} view: ${error.message}`), { exitCode: 1 });
      }
      await page.waitForTimeout(1200);
      if (pageErrors.length) throw Object.assign(new Error(`Runtime error in ${name} view: ${pageErrors.join('; ')}`), { exitCode: 1 });
      try {
        await page.screenshot({ path: join(output, `final-${name}.png`), timeout: 30000 });
      } catch (error) {
        throw transient(error);
      }
      console.log(`Captured ${name} (${width}x${height}) from ${url}`);
    } finally {
      await page?.close().catch(error => console.error(`Could not close capture page: ${error.message}`));
    }
  }
} catch (error) {
  console.error(error);
  exitCode = error.exitCode ?? 1;
} finally {
  if (browser) {
    try { await browser.close(); }
    catch (error) { console.error(`Browser close failed: ${error.message}`); exitCode ||= 75; }
  }
}
process.exitCode = exitCode;
NODE
