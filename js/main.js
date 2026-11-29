// Fitness Studio · Sube de nivel
// WhatsApp, menú, fondo vivo, intro del atleta y animaciones de scroll con anime.js.
import { animate, createTimeline, stagger, steps } from './vendor/anime.esm.min.js';
import { createPixelAthlete } from './pixel-athlete.js';
import { createPixelCoach } from './pixel-coach.js';
import { startGymScene } from './gym-scene.js';

/* ---------- WhatsApp (constante única) ---------- */
export const WHATSAPP = '573112717480';
export const waLink = (mensaje) => `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(mensaje)}`;

export const MENSAJES = {
  cortesia: () => 'Hola, vengo de la página y quiero agendar mi clase de cortesía.',
  plan: (el) => `Hola, me interesa el plan ${el.dataset.plan} de ${el.dataset.dias} días a la semana.`,
  single: () => 'Hola, me interesa la sesión única (Single, 1 crédito).',
  flotante: () => 'Hola, vengo de la página de Fitness Studio.',
  bot: (tema) => `Hola, estaba leyendo sobre ${tema} en la página y tengo una pregunta.`,
};

document.querySelectorAll('[data-wa]').forEach((el) => {
  const msg = MENSAJES[el.dataset.wa];
  if (!msg) return;
  el.href = waLink(msg(el));
  el.target = '_blank';
  el.rel = 'noopener';
});

const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const root = document.documentElement;

/* ---------- Fondo vivo: gimnasio pixel ---------- */
const gymCanvas = document.querySelector('[data-gym]');
if (gymCanvas) {
  // Se inicia cuando el navegador queda libre, para no frenar la carga de la primera pantalla
  const startGym = () => startGymScene(gymCanvas);
  if ('requestIdleCallback' in window) requestIdleCallback(startGym, { timeout: 1500 });
  else setTimeout(startGym, 300);
}

/* ---------- Menú móvil ---------- */
const nav = document.getElementById('nav');
const toggle = nav.querySelector('.nav__toggle');
const menu = document.getElementById('menu');
const setMenu = (open) => {
  nav.classList.toggle('is-open', open);
  toggle.setAttribute('aria-expanded', String(open));
  toggle.setAttribute('aria-label', open ? 'Cerrar menú' : 'Abrir menú');
  toggle.querySelector('use').setAttribute('href', `assets/icons/pixel-icons.svg#${open ? 'close' : 'menu'}`);
  document.body.style.overflow = open ? 'hidden' : '';
};
toggle.addEventListener('click', () => setMenu(!nav.classList.contains('is-open')));
menu.addEventListener('click', (e) => { if (e.target.closest('a')) setMenu(false); });
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && nav.classList.contains('is-open')) { setMenu(false); toggle.focus(); }
});
window.matchMedia('(min-width: 1024px)').addEventListener('change', (e) => { if (e.matches) setMenu(false); });

/* ---------- Progreso de la página en el menú ---------- */
const progressEl = nav.querySelector('[data-nav-progress]');
const sections = [...document.querySelectorAll('main section[data-section]')].filter((s) => s.offsetParent !== null);
const links = [...menu.querySelectorAll('ul a')];
const sectionIO = new IntersectionObserver((entries) => {
  entries.forEach((entry) => {
    if (!entry.isIntersecting) return;
    const i = sections.indexOf(entry.target);
    const p = Number((i / Math.max(1, sections.length - 1)).toFixed(3));
    if (reduceMotion) progressEl.style.setProperty('--p', p);
    else animate(progressEl, { scaleX: p, duration: 700, ease: 'outExpo' });
    links.forEach((a) => {
      if (a.hash === `#${entry.target.id}`) a.setAttribute('aria-current', 'true');
      else a.removeAttribute('aria-current');
    });
  });
}, { rootMargin: '-45% 0px -50% 0px' });
sections.forEach((s) => sectionIO.observe(s));

/* ---------- Utilidades ---------- */
const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const splitWords = (el, cls = 'w') => {
  const words = el.textContent.trim().split(/\s+/);
  el.innerHTML = words.map((w) => (cls === 'w'
    ? `<span class="w"><span class="w__in">${esc(w)}</span></span>`
    : `<span class="${cls}">${esc(w)}</span>`)).join(' ');
  return [...el.querySelectorAll(cls === 'w' ? '.w__in' : `.${cls}`)];
};
const onEnter = (el, fn, threshold = 0.2) => {
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => { if (e.isIntersecting) { io.unobserve(e.target); fn(e.target); } });
  }, { threshold, rootMargin: '0px 0px -8% 0px' });
  io.observe(el);
};
const cop = (v) => `$${(Math.round(v / 1000) * 1000).toLocaleString('es-CO')}`;
const countUp = (el, to, { duration = 1600, format } = {}) => {
  const o = { v: 0 };
  animate(o, {
    v: to, duration, ease: 'outExpo',
    onUpdate: () => { el.textContent = format ? format(o.v) : String(Math.round(o.v)); },
  });
};

/* ---------- HERO: el atleta levanta la barra ---------- */
const heroAthleteEl = document.querySelector('[data-hero-athlete]');
const athlete = heroAthleteEl
  ? createPixelAthlete(heroAthleteEl, { pose: reduceMotion ? 'overhead' : 'deadStart', disc: reduceMotion ? 55 : 0 })
  : null;
const balloon = document.querySelector('[data-balloon]');
const FRASES = ['¡Vamos!', '¡Una más!', '¡Sube de nivel!', '¡Bien hecho!', '¡Fuerza!'];
const say = (text) => {
  if (!balloon || reduceMotion) return;
  balloon.querySelector('p').textContent = text;
  animate(balloon, { opacity: [0, 1, 1, 0], scale: [0.6, 1, 1, 1], duration: 1600, ease: steps(8) });
};
const pulseDisc = () => athlete && animate(athlete.state, { disc: [55, 59, 55], duration: 500, ease: 'outQuad', onUpdate: athlete.render });
const heroCounters = [...document.querySelectorAll('.stats [data-count]')];
let repLoop = null;

/* ---------- Entrenador: entra, felicita al atleta y se va a la esquina ---------- */
const coachEl = document.querySelector('[data-coach]');
const coachBalloon = document.querySelector('[data-coach-balloon]');
const CORNER = 50;     // esquina izquierda (coordenadas del lienzo del entrenador)
// junto al atleta; en teléfono un poco más cerca para que el coach no se salga de la pantalla
const NEAR = window.matchMedia('(max-width: 767px)').matches ? 150 : 168;
const coach = coachEl ? createPixelCoach(coachEl, { cx: reduceMotion ? CORNER : 250, pose: reduceMotion ? 'cross' : 'stand' }) : null;
let coachBusy = false;
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const coachSay = (text) => {
  if (!coachBalloon || reduceMotion) return;
  coachBalloon.querySelector('p').textContent = text;
  // ubica el globo encima del entrenador (el lienzo va de -30.3 % a 130.3 % del escenario)
  const pct = -30.303 + (coach.state.cx / 212) * 160.606;
  coachBalloon.style.left = `${pct - 34}%`;
  animate(coachBalloon, { opacity: [0, 1, 1, 0], scale: [0.6, 1, 1, 1], duration: 1900, ease: steps(8) });
};
const COACH_LINES = ['¡Así se hace!', '¡Excelente técnica!', '¡Eso es, sube de nivel!', '¡Gran trabajo!'];
let coachVisits = 0;
async function coachVisit() {
  if (!coach || reduceMotion || coachBusy || !athlete) return;
  coachBusy = true;
  if (repLoop) repLoop.pause();
  athlete.to('overhead', { duration: 500 });
  const from = coach.state.cx;
  await coach.walkTo(NEAR, Math.max(550, Math.abs(from - NEAR) * 8));
  coachSay(COACH_LINES[coachVisits % COACH_LINES.length]);
  coachVisits += 1;
  for (let i = 0; i < 3; i++) { await coach.pose('clapOpen', 90); await coach.pose('clapShut', 80); }
  await coach.pose('thumb', 180);
  pulseDisc();
  await wait(800);
  say('¡Gracias, coach!');
  await wait(800);
  await coach.pose('stand', 140);
  await coach.walkTo(CORNER, Math.abs(NEAR - CORNER) * 8);
  await coach.pose('cross', 240);
  coachBusy = false;
  if (repLoop) { repLoop.seek(0); repLoop.play(); }
}

const startReps = () => {
  if (reduceMotion || !athlete || repLoop) return;
  repLoop = createTimeline({ loop: true });
  athlete.step(repLoop, 'overhead', { duration: 800 });
  athlete.step(repLoop, 'rack', { duration: 420, ease: 'inOutSine' });
  athlete.step(repLoop, 'hang', { duration: 400, ease: 'inOutSine' });
  athlete.step(repLoop, 'deadStart', { duration: 550, ease: 'inOutQuad' });
  athlete.step(repLoop, 'deadStart', { duration: 220 });
  athlete.step(repLoop, 'hang', { duration: 500, ease: 'inOutQuad' });
  athlete.step(repLoop, 'rack', { duration: 230, ease: 'outQuad' });
  athlete.step(repLoop, 'dip', { duration: 200, ease: 'inOutSine' });
  athlete.step(repLoop, 'overhead', { duration: 260, ease: 'outExpo' });
  setTimeout(coachVisit, 500);
  // Pausa el bucle cuando el hero no se ve.
  new IntersectionObserver(([e]) => (e.isIntersecting ? repLoop.play() : repLoop.pause()))
    .observe(document.getElementById('inicio'));
};

if (root.classList.contains('intro') && !reduceMotion && athlete) {
  const q = (k) => document.querySelector(`[data-intro="${k}"]`);
  const title = q('title');
  const words = splitWords(title);
  words.forEach((w) => { w.style.transform = 'translateY(110%)'; });
  athlete.state.alpha = 0;
  athlete.render();

  const tl = createTimeline({
    defaults: { ease: 'outExpo' },
    onComplete: () => { root.classList.remove('intro'); startReps(); },
  });
  tl.add(athlete.state, { disc: { from: 0, to: 55 }, duration: 1000, ease: 'outBack(1.3)', onUpdate: athlete.render }, 0)
    .add(athlete.state, { alpha: { from: 0, to: 1 }, duration: 400, ease: steps(4), onUpdate: athlete.render }, 350)
    .add(q('logo'), { opacity: { from: 0, to: 1 }, translateY: { from: 24, to: 0 }, duration: 800 }, 150)
    .add(title, { opacity: { from: 0, to: 1 }, duration: 1 }, 450)
    .add(words, { translateY: { from: '110%', to: '0%' }, duration: 700, delay: stagger(110), ease: steps(5) }, 450)
    .add([q('ctas')], { opacity: { from: 0, to: 1 }, translateY: { from: 18, to: 0 }, duration: 900, delay: stagger(110) }, 800)
    .add(q('stats'), { opacity: { from: 0, to: 1 }, duration: 1 }, 1000)
    .add(q('stats').children, { opacity: { from: 0, to: 1 }, translateY: { from: 22, to: 0 }, duration: 900, delay: stagger(100) }, 1000)
    .call(() => heroCounters.forEach((el) => countUp(el, +el.dataset.count)), 1050);
  // Levantamiento: peso muerto, cargada, empuje y barra arriba.
  athlete.step(tl, 'deadStart', { duration: 500 }, 600);
  athlete.step(tl, 'hang', { duration: 550, ease: 'inOutQuad' });
  athlete.step(tl, 'rack', { duration: 240, ease: 'outQuad' });
  athlete.step(tl, 'dip', { duration: 220, ease: 'inOutSine' });
  athlete.step(tl, 'overhead', { duration: 280, ease: 'outExpo' });
  tl.call(() => { pulseDisc(); say('¡Vamos!'); }, '<<');

  const skip = () => {
    tl.seek(tl.duration);
    window.removeEventListener('pointerdown', skip);
    window.removeEventListener('keydown', skip);
  };
  window.addEventListener('pointerdown', skip, { once: true });
  window.addEventListener('keydown', skip, { once: true });
} else {
  root.classList.remove('intro');
  if (athlete) { athlete.state.disc = 55; athlete.set('overhead'); }
  startReps();
}

/* ---------- Panel arcade: la palanca y los botones controlan al atleta ---------- */
const joyBall = document.querySelector('[data-joy]');
const joyShaft = document.querySelector('[data-joy-shaft]');
const liftBtn = document.querySelector('[data-lift]');
const repsEl = document.querySelector('[data-reps]');

if (athlete && joyBall) {
  const DIR_POSE = { up: 'overhead', down: 'frontSquat', left: 'deadStart', right: 'ohSquat' };
  const R = 26;                       // recorrido máximo de la palanca (px)
  const stick = { x: 0, y: 0 };
  let busy = null;                    // animación manual en curso
  let resumeTimer = null;
  let dir = null;
  let reps = 0;

  const takeControl = () => {
    if (repLoop) repLoop.pause();
    if (busy) { busy.pause(); busy = null; }
    clearTimeout(resumeTimer);
  };
  // Tras un rato sin tocar nada, el atleta vuelve a su rutina.
  const releaseControl = (delay = 1800) => {
    clearTimeout(resumeTimer);
    resumeTimer = setTimeout(() => {
      busy = athlete.to('overhead', {
        duration: 600,
        onComplete: () => { busy = null; if (repLoop) { repLoop.seek(0); repLoop.play(); } },
      });
    }, delay);
  };

  const drawStick = () => {
    joyBall.style.transform = `translate(${stick.x}px, ${stick.y}px)`;
    joyShaft.style.height = `${Math.hypot(stick.x, stick.y)}px`;
    joyShaft.style.transform = `rotate(${(Math.atan2(stick.y, stick.x) * 180) / Math.PI - 90}deg)`;
  };
  const applyDir = (d) => {
    if (d === dir) return;
    dir = d;
    takeControl();
    if (!d) return;
    busy = athlete.to(DIR_POSE[d], { duration: 380, ease: 'outQuad' });
  };
  const dirFrom = (x, y) => {
    if (Math.hypot(x, y) < 12) return null;
    if (Math.abs(x) > Math.abs(y)) return x > 0 ? 'right' : 'left';
    return y > 0 ? 'down' : 'up';
  };
  const springBack = () => {
    animate(stick, { x: 0, y: 0, duration: 800, ease: 'outElastic(1, .4)', onUpdate: drawStick });
    applyDir(null);
    releaseControl();
  };

  // Arrastre con mouse o dedo
  let center = null;
  joyBall.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    joyBall.setPointerCapture(e.pointerId);
    const r = joyBall.parentElement.getBoundingClientRect();
    center = { x: r.left + r.width / 2, y: r.top + r.height / 2 };
  });
  joyBall.addEventListener('pointermove', (e) => {
    if (!center) return;
    let x = e.clientX - center.x;
    let y = e.clientY - center.y;
    const len = Math.hypot(x, y);
    if (len > R) { x = (x / len) * R; y = (y / len) * R; }
    stick.x = x; stick.y = y;
    drawStick();
    applyDir(dirFrom(x, y));
  });
  const end = () => { if (!center) return; center = null; springBack(); };
  joyBall.addEventListener('pointerup', end);
  joyBall.addEventListener('pointercancel', end);

  // Teclado: flechas
  const KEYS = { ArrowUp: [0, -R], ArrowDown: [0, R], ArrowLeft: [-R, 0], ArrowRight: [R, 0] };
  joyBall.addEventListener('keydown', (e) => {
    const k = KEYS[e.key];
    if (!k) return;
    e.preventDefault();
    if (e.repeat) return;
    [stick.x, stick.y] = k;
    drawStick();
    applyDir(dirFrom(stick.x, stick.y));
  });
  joyBall.addEventListener('keyup', (e) => { if (KEYS[e.key]) springBack(); });

  // Botón A: cargada y press + repetición al marcador
  liftBtn.addEventListener('click', () => {
    takeControl();
    liftBtn.classList.add('is-pressed');
    setTimeout(() => liftBtn.classList.remove('is-pressed'), 140);
    const t = createTimeline({
      onComplete: () => {
        reps += 1;
        repsEl.textContent = String(reps).padStart(3, '0');
        animate(repsEl, { scale: [1.5, 1], duration: 500, ease: 'outBack(2)' });
        pulseDisc();
        say(FRASES[reps % FRASES.length]);
        if (reps % 5 === 0) setTimeout(coachVisit, 600);
        busy = null;
        releaseControl(2200);
      },
    });
    athlete.step(t, 'hang', { duration: 260, ease: 'inOutQuad' });
    athlete.step(t, 'rack', { duration: 220, ease: 'outQuad' });
    athlete.step(t, 'dip', { duration: 200, ease: 'inOutSine' });
    athlete.step(t, 'overhead', { duration: 260, ease: 'outExpo' });
    busy = t;
  });
}

/* ---------- Selector Hombre / Mujer ---------- */
const whoBtns = [...document.querySelectorAll('[data-gender]')];
if (athlete && whoBtns.length) {
  whoBtns.forEach((btn) => btn.addEventListener('click', () => {
    const g = btn.dataset.gender;
    if (g === athlete.getGender()) return;
    whoBtns.forEach((b) => {
      const on = b === btn;
      b.classList.toggle('is-on', on);
      b.setAttribute('aria-pressed', String(on));
    });
    if (reduceMotion) { athlete.setGender(g); return; }
    // se desvanece en escalones, cambia y vuelve a aparecer
    animate(athlete.state, {
      alpha: 0, duration: 220, ease: steps(4), onUpdate: athlete.render,
      onComplete: () => {
        athlete.setGender(g);
        animate(athlete.state, { alpha: 1, duration: 260, ease: steps(4), onUpdate: athlete.render });
        pulseDisc();
        say(g === 'f' ? '¡Vamos, campeona!' : '¡Vamos, campeón!');
      },
    });
  }));
}

/* ---------- Animaciones al entrar en pantalla ---------- */
if (!reduceMotion) {
  // Títulos: palabras que suben
  document.querySelectorAll('[data-split]').forEach((h) => {
    const words = splitWords(h);
    words.forEach((w) => { w.style.transform = 'translateY(110%)'; });
    onEnter(h, () => animate(words, { translateY: '0%', duration: 600, delay: stagger(90), ease: steps(5) }), 0.4);
  });

  // Citas: palabras que se encienden
  document.querySelectorAll('[data-words]').forEach((p) => {
    const words = splitWords(p, 'wq');
    // Arrancan en gris legible (más de 3:1) y se encienden a hueso.
    words.forEach((w) => { w.style.color = '#7d786f'; });
    onEnter(p, () => animate(words, { color: '#F3EFE6', duration: 500, delay: stagger(45), ease: 'outQuad' }), 0.5);
  });

  // Grupos que entran en cascada
  document.querySelectorAll('[data-stagger]').forEach((group) => {
    const items = group.matches('.stage--guide') ? [group] : [...group.children];
    const pop = group.classList.contains('inventory');
    items.forEach((it) => { it.style.opacity = '0'; });
    onEnter(group, () => animate(items, {
      opacity: { from: 0, to: 1 },
      translateY: { from: pop ? 0 : 36, to: 0 },
      scale: { from: pop ? 0.7 : 1, to: 1 },
      duration: pop ? 700 : 1000,
      delay: stagger(pop ? 80 : 110),
      ease: pop ? 'outBack(1.6)' : 'outExpo',
    }), 0.15);
  });

  // Números que cuentan
  document.querySelectorAll('main [data-count]').forEach((el) => {
    if (el.closest('.stats')) return;
    onEnter(el, () => countUp(el, +el.dataset.count), 0.6);
  });
  // Los precios se muestran siempre con su valor final (sin contador).

  // Barras de progreso (se observa la pista: el relleno en scaleX(0) no tiene área)
  const bars = [...document.querySelectorAll('progress[data-xp]')];
  bars.forEach((bar) => {
    const target = bar.value;
    bar.value = 0;
    onEnter(bar, () => {
      const group = bar.closest('ul');
      const i = group ? [...group.querySelectorAll('progress[data-xp]')].indexOf(bar) : 0;
      const o = { v: 0 };
      animate(o, { v: target, duration: 1200, delay: 200 + i * 160, ease: steps(10), onUpdate: () => { bar.value = o.v; } });
    }, 0.6);
  });

  // Línea 2016 → 2026 y recorrido de las fases de la clase
  const line = document.querySelector('[data-line]');
  if (line) {
    line.style.transform = 'scaleY(0)';
    onEnter(line.closest('.historia__years'), () => animate(line, { scaleY: 1, duration: 1800, ease: 'inOutQuart' }), 0.3);
  }
  const track = document.querySelector('[data-track]');
  if (track) {
    track.style.transform = 'scaleX(0)';
    onEnter(track.closest('.stages-wrap'), () => {
      animate(track, { scaleX: 1, duration: 1600, ease: 'inOutQuart', delay: 300 });
      animate('.stage__dot', { scale: [0, 1.4, 1], duration: 700, delay: stagger(450, { start: 300 }), ease: 'outQuad' });
    }, 0.3);
  }

  // Cierre: el título respira
  const closing = document.querySelector('.closing-sec .btn');
  if (closing) onEnter(closing, () => animate(closing, { scale: [0.8, 1.08, 1], opacity: { from: 0, to: 1 }, duration: 900, ease: 'outBack(1.4)' }), 0.5);
}

/* ---------- Certificaciones ---------- */
const badges = document.querySelector('[data-badges]');
const badgesToggle = document.querySelector('[data-badges-toggle]');
const unlock = (items) => {
  if (reduceMotion || !items.length) return;
  animate(items, { opacity: { from: 0, to: 1 }, translateY: { from: 18, to: 0 }, duration: 700, delay: stagger(70), ease: 'outExpo' });
  animate(items.map((i) => i.querySelector('.badge__icon')), {
    scale: { from: 0, to: 1 }, rotate: { from: -90, to: 0 }, duration: 700, delay: stagger(70, { start: 150 }), ease: 'outBack(2)',
  });
};
if (badges) {
  if (!reduceMotion) {
    const visibles = [...badges.querySelectorAll('.badge:not([data-extra])')];
    visibles.forEach((b) => { b.style.opacity = '0'; });
    onEnter(badges, () => unlock(visibles), 0.1);
  }
  badgesToggle.addEventListener('click', () => {
    const open = !badges.classList.contains('is-open');
    badges.classList.toggle('is-open', open);
    badgesToggle.setAttribute('aria-expanded', String(open));
    badgesToggle.querySelector('[data-label]').textContent = open ? 'Ver menos' : 'Ver todas las certificaciones';
    if (open) unlock([...badges.querySelectorAll('[data-extra]')]);
  });
}

/* ---------- WhatsApp flotante: en móvil se esconde mientras el CTA del hero se ve ---------- */
const floatEl = document.querySelector('.float');
const heroEl = document.getElementById('inicio');
if (floatEl && heroEl) {
  new IntersectionObserver(([e]) => floatEl.classList.toggle('is-tucked', e.intersectionRatio > 0.3), { threshold: [0, 0.3, 0.6] }).observe(heroEl);
}

/* ---------- Salón de la fama: galería + lightbox ---------- */
const gallery = document.querySelector('[data-gallery]');
const lightbox = document.querySelector('[data-lightbox]');
if (gallery && lightbox) {
  if (gallery.querySelector('[data-full]')) gallery.closest('section').classList.remove('is-empty');
  const fig = lightbox.querySelector('[data-lightbox-fig]');
  gallery.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-full]');
    if (!btn) return;
    const thumb = btn.querySelector('img');
    const img = new Image();
    img.src = btn.dataset.full;
    img.alt = thumb ? thumb.alt : '';
    fig.replaceChildren(img);
    lightbox.showModal();
  });
  lightbox.querySelector('[data-lightbox-close]').addEventListener('click', () => lightbox.close());
  lightbox.addEventListener('click', (e) => { if (e.target === lightbox) lightbox.close(); });
}

/* ---------- SCORE y monedas: +100 por sección nueva, +50 por botón ---------- */
const scoreEl = document.querySelector('[data-score]');
let score = 0;
const addScore = (n) => {
  if (!scoreEl) return;
  const o = { v: score };
  score += n;
  if (reduceMotion) { scoreEl.textContent = String(score).padStart(6, '0'); return; }
  animate(o, { v: score, duration: 500, ease: steps(6), onUpdate: () => { scoreEl.textContent = String(Math.round(o.v)).padStart(6, '0'); } });
  animate(scoreEl, { scale: [1.4, 1], duration: 400, ease: 'outBack(2)' });
};
const visited = new Set(['inicio']);
const scoreIO = new IntersectionObserver((entries) => {
  entries.forEach((e) => {
    if (e.isIntersecting && !visited.has(e.target.id)) { visited.add(e.target.id); addScore(100); }
  });
}, { rootMargin: '-45% 0px -50% 0px' });
sections.forEach((sec) => scoreIO.observe(sec));

const coinBurst = (x, y, pts) => {
  for (let i = 0; i < 5; i++) {
    const c = document.createElement('span');
    c.className = 'coin';
    c.style.left = `${x - 7}px`;
    c.style.top = `${y - 7}px`;
    document.body.appendChild(c);
    animate(c, {
      translateX: (Math.random() - 0.5) * 90,
      translateY: [{ to: -50 - Math.random() * 50, ease: 'outQuad' }, { to: 30, ease: 'inQuad' }],
      opacity: [{ to: 1, duration: 500 }, { to: 0, duration: 300 }],
      duration: 800,
      ease: steps(8),
      onComplete: () => c.remove(),
    });
  }
  const t = document.createElement('span');
  t.className = 'coin-pts';
  t.textContent = `+${pts}`;
  t.style.left = `${x + 10}px`;
  t.style.top = `${y - 24}px`;
  document.body.appendChild(t);
  animate(t, { translateY: -40, opacity: [1, 0], duration: 900, ease: steps(9), onComplete: () => t.remove() });
};
document.addEventListener('pointerdown', (e) => {
  const target = e.target.closest('.btn, .arcade, .wa-float, .who');
  if (!target) return;
  addScore(50);
  if (!reduceMotion) coinBurst(e.clientX, e.clientY, 50);
});
