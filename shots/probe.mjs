import puppeteer from 'puppeteer-core';
const browser = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true, args: ['--no-sandbox', '--mute-audio'] });
const page = await browser.newPage();
await page.setViewport({ width: 1024, height: 640 });
page.on('pageerror', (e) => console.log('[pageerror]', e.message));
await page.goto('http://127.0.0.1:8080/index.html', { waitUntil: 'load' });
await page.evaluate('window.__debugDraw = true');
await new Promise((r) => setTimeout(r, 800));
const out = await page.evaluate(() => {
  const el = document.getElementById('stage');
  const gl = el.getContext('webgl2');
  const w = el.width, h = el.height;
  const buf = new Uint8Array(w * h * 4);
  gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, buf);
  const at = (x, y) => { const i = ((h - 1 - y) * w + x) * 4; return [buf[i], buf[i + 1], buf[i + 2]].join(','); };
  const find = (r, g, b) => {
    for (let y = 0; y < h; y += 1) for (let x = 0; x < w; x += 1) {
      const i = ((h - 1 - y) * w + x) * 4;
      if (Math.abs(buf[i] - r) < 26 && Math.abs(buf[i + 1] - g) < 26 && Math.abs(buf[i + 2] - b) < 26) return [x, y];
    }
    return null;
  };
  return { top: at(93, 98), bottom: at(93, 613), magenta: find(255, 0, 255), green: find(0, 255, 0), cyan: find(0, 255, 255), state: window.__state() };
});
console.log(JSON.stringify(out));
await page.screenshot({ path: 'shots/probe.png' });
await browser.close();
