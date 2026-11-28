// Prueba cuadro a cuadro: el atleta y el coach deben verse completos en pantalla durante toda la secuencia.
import puppeteer, { KnownDevices } from 'puppeteer-core';
const url = process.argv[2] || 'http://localhost:5173/';
const devs = ['iPhone 13', 'iPhone SE', 'Pixel 5', 'Galaxy S8', 'iPhone 13 Pro Max'];
const b = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: 'new' });
const p = await b.newPage();
for (const d of devs) {
  const dev = KnownDevices[d];
  await p.emulate({ ...dev, viewport: { ...dev.viewport, height: dev.viewport.height - 110 } });
  await p.goto(url, { waitUntil: 'networkidle0' });
  let worst = { cut: 0, frames: 0 };
  for (let t = 0; t < 40; t++) {
    const r = await p.evaluate(() => {
      const box = (cv) => {
        const c = cv.getContext('2d'); const { width: w, height: h } = cv;
        const d = c.getImageData(0, 0, w, h).data; let x0 = w, x1 = -1, y0 = h, y1 = -1;
        for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (d[(y * w + x) * 4 + 3] > 0) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
        if (x1 < 0) return null;
        const r = cv.getBoundingClientRect(), sx = r.width / w, sy = r.height / h;
        return { l: r.left + x0 * sx, r: r.left + (x1 + 1) * sx, t: r.top + y0 * sy, b: r.top + (y1 + 1) * sy };
      };
      const navB = document.querySelector('.nav').getBoundingClientRect().bottom;
      const out = [];
      for (const [n, s] of [['atleta', '.lift'], ['coach', '.coach-sprite']]) {
        const bx = box(document.querySelector(s));
        if (bx && (bx.l < -0.5 || bx.r > innerWidth + 0.5 || bx.t < navB - 0.5)) out.push(`${n} l${Math.round(bx.l)} r${Math.round(bx.r)} t${Math.round(bx.t)}`);
      }
      return out;
    });
    worst.frames++;
    if (r.length) { worst.cut++; worst.last = r.join(' | '); }
    await new Promise(res => setTimeout(res, 250));
  }
  console.log(d.padEnd(18), `cuadros con corte: ${worst.cut}/${worst.frames}`, worst.last || '');
  await p.screenshot({ path: `tools/_f-${d.replace(/\s/g, '')}.png` });
}
await b.close();
