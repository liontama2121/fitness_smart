// Revisión automática de la landing: fuentes, pendientes, precios, hero y solapes en móvil.
import puppeteer, { KnownDevices } from 'puppeteer-core';
const url = 'http://localhost:5173/';
const b = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: 'new' });
const p = await b.newPage();
const errs = []; p.on('pageerror', e => errs.push(e.message));
const inter = (a, c) => a && c && a.left < c.right && c.left < a.right && a.top < c.bottom && c.top < a.bottom;

/* ---- escritorio: fuentes, pendientes, precios, hero ---- */
for (const w of [1280, 1440, 1920]) {
  await p.setViewport({ width: w, height: w === 1920 ? 1080 : 860 });
  await p.goto(url, { waitUntil: 'networkidle0' });
  await new Promise(r => setTimeout(r, 4500));
  const r = await p.evaluate(() => {
    const R = (s) => document.querySelector(s).getBoundingClientRect();
    const deck = R('.deck'), t = R('.hero__title'), s = R('.hero__sub');
    const ov = (a, c) => a.left < c.right && c.left < a.right && a.top < c.bottom && c.top < a.bottom;
    return { deckSobreTitulo: ov(deck, t), deckSobreSub: ov(deck, s) };
  });
  console.log(`hero ${w}px`, JSON.stringify(r));
  if (w === 1280) {
    const g = await p.evaluate(() => {
      const fam = (s) => getComputedStyle(document.querySelector(s)).fontFamily.split(',')[0];
      const small = [];
      document.querySelectorAll('#historia p, #coach p, #entrenamiento p, #entrenamiento .clase__d, #hibrido p, #hibrido li, #ubicacion p, #progreso p, #planes p').forEach((el) => {
        if (el.offsetParent === null) return;
        const fs = parseFloat(getComputedStyle(el).fontSize);
        if (fs < 16.9 && !el.closest('.label') && !el.classList.contains('label')) small.push((el.className || el.tagName) + ':' + el.textContent.trim().slice(0, 30) + ':' + fs);
      });
      const txt = document.body.innerText;
      return {
        parrafo: fam('#historia .prose p'), titulo: fam('.h2'), boton: fam('.btn'),
        ligaduras: getComputedStyle(document.body).fontVariantLigatures,
        pendienteVisible: txt.includes('[PENDIENTE'),
        palabras: ['Fitness Studio', 'confianza', 'desafiando'].every((w) => txt.includes(w)),
        precios: [...document.querySelectorAll('.plan__num')].map((e) => e.textContent).join(' ') + ' | ' + document.querySelector('.single strong').textContent,
        menos17px: [...new Set(small)].slice(0, 8),
      };
    });
    console.log('textos', JSON.stringify(g, null, 0));
    await p.evaluate(() => document.querySelector('#historia .prose').scrollIntoView({ block: 'start' }));
    await new Promise(r => setTimeout(r, 1500));
    const pr = await (await p.$('#historia .prose')).boundingBox();
    await p.screenshot({ path: 'capturas/historia-texto-1280.png', clip: { x: pr.x, y: Math.max(70, pr.y), width: pr.width, height: 520 } });
  }
  await p.screenshot({ path: `capturas/hero-${w}.png` });
}

/* ---- móvil 360 y 390: el minijuego, el coach (bot) y WhatsApp no se tapan ---- */
for (const w of [360, 390]) {
  await p.emulate({ ...KnownDevices['Pixel 5'], viewport: { width: w, height: 760, deviceScaleFactor: 2, isMobile: true, hasTouch: true } });
  await p.goto(url, { waitUntil: 'networkidle0' });
  await new Promise(r => setTimeout(r, 4000));
  const H = await p.evaluate(() => document.documentElement.scrollHeight);
  const problems = new Set();
  let shot = 0;
  for (let y = 0; y < H; y += 300) {
    await p.evaluate((y) => window.scrollTo(0, y), y);
    await new Promise(r => setTimeout(r, 650));
    const r = await p.evaluate(() => {
      const vis = (el) => { if (!el) return null; const cs = getComputedStyle(el); if (cs.display === 'none' || cs.visibility === 'hidden' || +cs.opacity < 0.05) return null; const r = el.getBoundingClientRect(); return r.width && r.bottom > 0 && r.top < innerHeight ? r : null; };
      const fig = vis(document.querySelector('.cguide.is-on .cguide__fig'));
      const bal = document.querySelector('.cguide.is-on:not(.is-min) .cguide__balloon');
      const balR = vis(bal);
      const wa = vis(document.querySelector('.float:not(.is-tucked) .wa-float'));
      const deck = vis(document.querySelector('.deck'));
      const ov = (a, c) => a && c && a.left < c.right && c.left < a.right && a.top < c.bottom && c.top < a.bottom;
      const out = [];
      if (ov(fig, wa)) out.push('coach/WhatsApp');
      if (ov(balR, wa)) out.push('globo/WhatsApp');
      if (ov(deck, wa)) out.push('minijuego/WhatsApp');
      if (ov(deck, fig) || ov(deck, balR)) out.push('minijuego/coach');
      // botones o enlaces de la página tapados por los flotantes
      const flo = [fig, balR, wa].filter(Boolean);
      document.querySelectorAll('main a, main button').forEach((el) => {
        if (el.closest('.cguide') || el.closest('.float')) return;
        const rr = vis(el); if (!rr) return;
        if ([fig, balR].filter(Boolean).some((f) => ov(f, rr))) out.push('coach tapa: ' + (el.textContent.trim().slice(0, 28) || el.className)); else if (wa && ov(wa, rr)) out.push('WA de paso: ' + (el.textContent.trim().slice(0, 20) || el.className));
      });
      return out;
    });
    r.forEach((x) => problems.add(x));
    if (y % 1200 === 0 && shot < 8) { await p.screenshot({ path: `capturas/movil-${w}-${String(++shot).padStart(2, '0')}.png` }); }
  }
  const real = [...problems].filter((x) => !x.startsWith('WA de paso'));
  const paso = [...problems].filter((x) => x.startsWith('WA de paso'));
  console.log(`móvil ${w}px solapes reales:`, real.length ? real.join(' · ') : 'ninguno');
  console.log(`móvil ${w}px WhatsApp flotante pasa sobre (al bajar):`, paso.length);
  await p.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  await new Promise(r => setTimeout(r, 600));
  const finalOk = await p.evaluate(() => { const wa = document.querySelector('.wa-float').getBoundingClientRect(); const legal = document.querySelector('.footer__legal').getBoundingClientRect(); return legal.bottom <= wa.top || legal.right <= wa.left; });
  console.log(`móvil ${w}px al final, WhatsApp no tapa el pie de página:`, finalOk);
  // chat del coach abierto
  await p.evaluate(() => document.getElementById('planes').scrollIntoView());
  await new Promise(r => setTimeout(r, 1500));
  await p.evaluate(() => document.querySelector('#planes .cnote [data-bot-open]').click());
  await new Promise(r => setTimeout(r, 900));
  await p.screenshot({ path: `capturas/movil-${w}-chat.png` });
  await p.keyboard.press('Escape');
}
console.log('errores', errs);
await b.close();
