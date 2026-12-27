// The eye check: each screenshot drawn at 768, 384 and 192 pixels wide, saved as a PNG, so the
// shots can be judged at the sizes a judge's grid and a thumbnail actually show.
//
//   node shots/eyes.mjs [dir]

import { mkdirSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import puppeteer from 'puppeteer-core';

const dir = process.argv[2] ?? 'screenshots';
const out = 'shots/eye';
mkdirSync(out, { recursive: true });

const browser = await puppeteer.launch({
  executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe',
  headless: true,
  args: ['--no-sandbox', '--mute-audio'],
});
const page = await browser.newPage();
const files = readdirSync(dir).filter((n) => /\.(jpg|jpeg|png)$/i.test(n)).sort();

for (const name of files) {
  const data = readFileSync(join(dir, name)).toString('base64');
  const ext = name.toLowerCase().endsWith('.png') ? 'png' : 'jpeg';
  for (const width of [768, 384, 192]) {
    const height = Math.round((width * 640) / 1024);
    await page.setViewport({ width, height });
    await page.setContent(
      `<html><body style="margin:0;background:#000"><img src="data:image/${ext};base64,${data}" style="display:block;width:${width}px;height:${height}px"></body></html>`,
      { waitUntil: 'load' },
    );
    const target = join(out, `${width}-${name.replace(/\.(jpg|jpeg|png)$/i, '')}.png`);
    await page.screenshot({ path: target, clip: { x: 0, y: 0, width, height } });
    console.log(`${target}`);
  }
}
await browser.close();
