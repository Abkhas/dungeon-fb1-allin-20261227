// Load one page and print every console line and error. For debugging the game's boot.
import puppeteer from 'puppeteer-core';

const url = process.argv[2] ?? 'http://127.0.0.1:8080/index.html';
const browser = await puppeteer.launch({
  executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe',
  headless: true,
  args: ['--no-sandbox', '--mute-audio'],
});
const page = await browser.newPage();
await page.setViewport({ width: 1024, height: 640 });
page.on('console', (m) => console.log(`[${m.type()}] ${m.text()}`));
page.on('pageerror', (e) => console.log(`[pageerror] ${e.message}\n${e.stack ?? ''}`));
page.on('requestfailed', (r) => console.log(`[reqfail] ${r.url()} ${r.failure()?.errorText}`));
page.on('response', (r) => {
  if (r.status() >= 400) console.log(`[http ${r.status()}] ${r.url()}`);
});
await page.goto(url, { waitUntil: 'load' });
await new Promise((r) => setTimeout(r, 2500));
console.log('ready:', await page.evaluate('window.__shotReady'));
console.log('state:', JSON.stringify(await page.evaluate('typeof window.__state === "function" ? window.__state() : null')));
const probe = await page.evaluate(() => {
  const el = document.getElementById('stage');
  const gl = el.getContext('webgl2');
  const w = el.width;
  const h = el.height;
  const buf = new Uint8Array(w * h * 4);
  gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, buf);
  let best = -1;
  let bx = 0;
  let by = 0;
  for (let y = 0; y < h; y += 2) {
    for (let x = 0; x < w; x += 2) {
      const i = ((h - 1 - y) * w + x) * 4;
      const v = buf[i] + buf[i + 1] + buf[i + 2];
      if (v > best) {
        best = v;
        bx = x;
        by = y;
      }
    }
  }
  const lum = (x, y) => {
    const i = ((h - 1 - y) * w + x) * 4;
    return buf[i] + buf[i + 1] + buf[i + 2];
  };
  const col = [];
  for (let y = 0; y < h; y += 40) col.push(`${y}:${lum(487, y)}`);
  const row = [];
  for (let x = 0; x < w; x += 64) row.push(`${x}:${lum(x, 495)}`);
  return { w, h, brightest: [bx, by], value: best, col: col.join(' '), row: row.join(' ') };
});
console.log('probe:', JSON.stringify(probe));
await page.screenshot({ path: 'shots/debug.png' });
await browser.close();
