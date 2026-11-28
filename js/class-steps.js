// "Así es una clase": pantalla arcade que explica la clase paso a paso con los personajes pixel.
// Avanza sola (barra de progreso) mientras la sección está en pantalla; cada paso también se puede elegir.
import { animate, createTimeline, steps } from './vendor/anime.esm.min.js';
import { createPixelAthlete } from './pixel-athlete.js';
import { createPixelCoach, COACH_POSES } from './pixel-coach.js';

const root = document.querySelector('[data-clase]');
const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

if (root) {
  const A = createPixelAthlete(root.querySelector('[data-clase-athlete]'), { pose: 'stand', disc: 0 });
  const C = createPixelCoach(root.querySelector('[data-clase-coach]'), { cx: 250 });
  const stepBtns = [...root.querySelectorAll('[data-clase-step]')];
  const phaseEl = root.querySelector('[data-clase-phase]');
  const progress = root.querySelector('[data-clase-progress]');
  const balloon = root.querySelector('[data-clase-balloon]');
  const STEP_MS = 4800;
  const CORNER = 52, NEAR = 150;

  let loops = [];
  let current = -1;
  let timer = null;
  let token = 0;
  const stopLoops = () => { loops.forEach((l) => l && l.pause()); loops = []; };
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const talk = (text) => {
    if (reduce || !balloon) return;
    balloon.querySelector('p').textContent = text;
    animate(balloon, { opacity: [0, 1, 1, 0], scale: [0.6, 1, 1, 1], duration: 2200, ease: steps(8) });
  };
  const loop = (fn) => { const tl = createTimeline({ loop: true }); fn(tl); loops.push(tl); return tl; };

  // Cada paso: pose inicial + movimiento en bucle. Solo información del cliente.
  const STEPS = [
    {
      async run(t) {
        A.state.bar = 0; A.set('stand');
        C.set('stand', { cx: 250 });
        loop((tl) => {
          A.step(tl, 'overhead', { duration: 260, ease: 'outQuad' });
          A.step(tl, 'stand', { duration: 260, ease: 'inQuad' });
        });
        await C.walkTo(NEAR, 650);
        if (t !== token) return;
        talk('¡A calentar!');
        loop((tl) => {
          tl.add(C.state, { ...COACH_POSES.clapOpen, duration: 160, onUpdate: C.render })
            .add(C.state, { ...COACH_POSES.clapShut, duration: 140, onUpdate: C.render });
        });
      },
    },
    {
      async run(t) {
        A.state.bar = 1; A.set('hang');
        C.set('cross', { cx: CORNER });
        talk('¡Fuerza!');
        loop((tl) => {
          A.step(tl, 'rack', { duration: 320, ease: 'outQuad' });
          A.step(tl, 'dip', { duration: 280, ease: 'inOutSine' });
          A.step(tl, 'overhead', { duration: 360, ease: 'outExpo' });
          A.step(tl, 'overhead', { duration: 700 });
          A.step(tl, 'rack', { duration: 600, ease: 'inOutSine' });
          A.step(tl, 'hang', { duration: 500, ease: 'inOutSine' });
        });
      },
    },
    {
      async run(t) {
        A.state.bar = 1; A.set('rack');
        C.set('cross', { cx: CORNER });
        loop((tl) => {
          A.step(tl, 'frontSquat', { duration: 800, ease: 'inOutSine' });
          A.step(tl, 'rack', { duration: 700, ease: 'inOutSine' });
        });
        await C.walkTo(NEAR, 850);
        if (t !== token) return;
        await C.pose('point', 250);
        talk('¡Codos arriba, así!');
        await wait(1000);
        if (t !== token) return;
        await C.pose('thumb', 250);
      },
    },
    {
      async run(t) {
        A.state.bar = 0; A.set('stand');
        C.set('stand', { cx: NEAR });
        talk('¡Respira!');
        loop((tl) => {
          A.step(tl, 'overhead', { duration: 1400, ease: 'inOutSine' });
          A.step(tl, 'overhead', { duration: 600 });
          A.step(tl, 'stand', { duration: 1400, ease: 'inOutSine' });
          A.step(tl, 'stand', { duration: 500 });
        });
        await wait(700);
        if (t !== token) return;
        await C.pose('cross', 400);
      },
    },
  ];

  const go = async (i, { user = false } = {}) => {
    if (i === current && !user) return;
    current = i;
    token += 1;
    const t = token;
    stopLoops();
    stepBtns.forEach((b, k) => {
      b.classList.toggle('is-on', k === i);
      if (k === i) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current');
    });
    phaseEl.textContent = `Paso ${i + 1} de ${STEPS.length}`;
    if (reduce) {
      A.state.bar = i === 1 || i === 2 ? 1 : 0;
      A.set(i === 1 ? 'overhead' : i === 2 ? 'frontSquat' : 'stand');
      C.set(i === 2 ? 'point' : 'cross', { cx: i === 2 ? NEAR : CORNER });
      return;
    }
    // transición pixel: aparece en escalones
    animate([A.el, C.el], { opacity: [0, 1], duration: 300, ease: steps(4) });
    animate(stepBtns[i], { translateX: [-6, 0], duration: 300, ease: steps(3) });
    STEPS[i].run(t);
    // barra de progreso del paso
    const o = { v: 0 };
    progress.value = 0;
    clearTimeout(timer);
    loops.push(animate(o, { v: 100, duration: STEP_MS, ease: 'linear', onUpdate: () => { progress.value = o.v; } }));
    timer = setTimeout(() => { if (t === token) go((i + 1) % STEPS.length); }, STEP_MS);
  };

  stepBtns.forEach((b, i) => b.addEventListener('click', () => go(i, { user: true })));

  // Arranca cuando la sección se ve; se pausa cuando no.
  let visible = false;
  new IntersectionObserver(([e]) => {
    if (e.isIntersecting && !visible) { visible = true; current = -1; go(0); }
    if (!e.isIntersecting && visible) { visible = false; token += 1; stopLoops(); clearTimeout(timer); }
  }, { threshold: 0.35 }).observe(root);
  go(0);
}
