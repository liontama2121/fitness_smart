// Prueba funcional: enlaces WhatsApp, bot (todos los temas + búsqueda), barras XP, menú móvil.
import puppeteer from 'puppeteer-core';
const b = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: 'new' });
const p = await b.newPage();
const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => m.type() === 'error' && errs.push(m.text()));
await p.setViewport({ width: 1280, height: 860 });
await p.goto('http://localhost:5173/', { waitUntil: 'networkidle0' });

// 1. WhatsApp
const wa = await p.$$eval('[data-wa]', els => els.map(e => decodeURIComponent(e.href)));
const bad = wa.filter(h => !h.startsWith('https://wa.me/573112717480?text=Hola'));
console.log('WA links:', wa.length, 'malos:', bad.length);
console.log([...new Set(wa.map(h => h.split('text=')[1]))].join('\n'));

// 2. Barras de estadísticas
await p.evaluate(() => document.querySelector('#progreso').scrollIntoView());
await new Promise(r => setTimeout(r, 2000));
console.log('stat bars:', await p.$$eval('.stat-bars [data-xp]', els => els.map(e => e.getBoundingClientRect().width.toFixed(0))));
await p.evaluate(() => document.querySelector('#progreso').scrollIntoView());
await new Promise(r => setTimeout(r, 300));
await p.screenshot({ path: 'tools/_stats.png' });

if (await p.$('#bot')) {
// 3. Bot (el botón Preguntar vive en el guía, visible tras el hero)
await p.evaluate(() => document.getElementById('historia').scrollIntoView());
await new Promise(r => setTimeout(r, 2200));
await p.click('[data-bot-open]');
await new Promise(r => setTimeout(r, 800));
const greet = await p.$eval('[data-bot-msg]', e => e.textContent);
const focusIn = await p.evaluate(() => document.getElementById('bot').contains(document.activeElement));
console.log('saludo:', greet, '| foco dentro:', focusIn);
await p.screenshot({ path: 'tools/_bot.png' });
const n = await p.$$eval('.bot__opt', e => e.length);
const fails = [];
for (let i = 0; i < n; i++) {
  await p.evaluate(i => document.querySelectorAll('.bot__opt')[i].click(), i);
  await new Promise(r => setTimeout(r, 700));
  const msg = await p.$eval('[data-bot-msg]', e => e.textContent);
  const opts = await p.$$eval('.bot__opt', e => e.map(x => x.textContent));
  const waOk = await p.$eval('.bot__opt--wa', e => decodeURIComponent(e.href).includes('estaba leyendo sobre')).catch(() => false);
  if (!opts.includes('Volver al menú') || !waOk || !msg) fails.push(i);
  if (i === 5) await p.screenshot({ path: 'tools/_bot-ans.png' });
  await p.evaluate(() => [...document.querySelectorAll('.bot__opt')].find(b => b.textContent === 'Volver al menú').click());
  await new Promise(r => setTimeout(r, 700));
}
console.log('temas:', n, 'fallos:', fails);
for (const q of ['¿Cuánto cuesta?', 'horario', 'Dónde queda', 'hyrox', 'tienen piscina?', 'puedo llevar la BICI']) {
  await p.$eval('#bot-q', (e, q) => { e.value = q; }, q);
  await p.click('.bot__search button');
  await new Promise(r => setTimeout(r, 750));
  console.log(' busca', JSON.stringify(q), '->', (await p.$eval('[data-bot-msg]', e => e.textContent)).slice(0, 60));
}
await p.keyboard.press('Escape');
await new Promise(r => setTimeout(r, 200));
console.log('cerrado con Esc:', await p.$eval('#bot', e => e.hidden), '| foco vuelve:', await p.evaluate(() => document.activeElement.matches('[data-bot-open]')));

}
// 4. Logros
await p.click('[data-badges-toggle]');
console.log('logros visibles:', await p.$$eval('.badge', e => e.filter(x => x.offsetParent).length));

// 5. Menú móvil
await p.setViewport({ width: 360, height: 780 });
await p.click('.nav__toggle');
await new Promise(r => setTimeout(r, 500));
await p.screenshot({ path: 'tools/_menu.png' });
console.log('menú abierto:', await p.$eval('.nav__toggle', e => e.getAttribute('aria-expanded')));
console.log('errores:', errs);
await b.close();
