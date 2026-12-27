// Capture the four screenshots from the real game in headless Chrome: one page load per shot,
// `?shot=` picks the staged scene, the page is captured once it has painted twice. Every request
// the page makes is recorded, so a shot can prove the game asks the network for nothing.
//
//   node serve.ts            (in another shell, from the repo root)
//   node shots/capture.mjs [baseUrl] [outDir]

import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import puppeteer from 'puppeteer-core';

const BASE = process.argv[2] ?? 'http://127.0.0.1:8080/index.html';
const OUT = process.argv[3] ?? 'screenshots';
const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const SHOTS = [
  ['1-cover.jpg', 'cover'],
  ['2-system.jpg', 'system'],
  ['3-deep.jpg', 'deep'],
  ['4-boss.jpg', 'boss'],
];

mkdirSync(OUT, { recursive: true });

const browser = await puppeteer.launch({
  executablePath: CHROME,
  headless: true,
  args: ['--no-sandbox', '--disable-gpu-sandbox', '--force-device-scale-factor=1', '--mute-audio', '--hide-scrollbars'],
});

const report = [];

for (const [name, shot] of SHOTS) {
  const page = await browser.newPage();
  await page.setViewport({ width: 1024, height: 640, deviceScaleFactor: 1 });
  const errors = [];
  const requests = [];
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(`console: ${msg.text()}`);
  });
  page.on('pageerror', (err) => errors.push(`pageerror: ${err.message}`));
  page.on('request', (req) => requests.push(req.url()));

  await page.goto(`${BASE}?shot=${shot}`, { waitUntil: 'load', timeout: 30000 });
  await page.waitForFunction('window.__shotReady === true', { timeout: 20000 });
  await new Promise((r) => setTimeout(r, 600));
  const state = await page.evaluate('window.__state()');

  let bytes = 0;
  let quality = 90;
  for (const q of [90, 84, 78, 72, 66]) {
    quality = q;
    const buffer = await page.screenshot({ type: 'jpeg', quality: q, clip: { x: 0, y: 0, width: 1024, height: 640 } });
    if (buffer.length <= 250000) {
      writeFileSync(join(OUT, name), buffer);
      bytes = buffer.length;
      break;
    }
    bytes = buffer.length;
  }

  const external = requests.filter((u) => !u.startsWith('http://127.0.0.1:8080/') && !u.startsWith('data:') && !u.startsWith('blob:'));
  report.push({ name, shot, bytes, quality, state, errors, requests: requests.length, external });
  console.log(`${name}: ${bytes} bytes, q${quality}, errors=${errors.length}, requests=${requests.length}, external=${external.length}`);
  console.log(`  state ${JSON.stringify(state)}`);
  if (errors.length > 0) for (const e of errors) console.log(`  ! ${e}`);
  if (external.length > 0) for (const u of external) console.log(`  ! network ${u}`);
  await page.close();
}

await browser.close();
writeFileSync(join(OUT, '..', 'shots', 'report.json'), JSON.stringify(report, null, 2));
const failed = report.some((r) => r.errors.length > 0 || r.external.length > 0 || r.bytes > 262144);
process.exitCode = failed ? 1 : 0;
