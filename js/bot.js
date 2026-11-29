// Guía NPC: preguntas frecuentes con botones, sin IA ni servidor.
import { createTimer, createTimeline } from './vendor/anime.esm.min.js';
import { waLink, MENSAJES } from './main.js';
import { SALUDO, NO_ENCONTRADO, TEMAS } from './bot-data.js';
import { createPixelCoach, COACH_POSES } from './pixel-coach.js';

const panel = document.getElementById('bot');
const openBtn = document.querySelector('[data-bot-open]');
const openers = () => [...document.querySelectorAll('[data-bot-open]')];
const closeBtn = panel.querySelector('[data-bot-close]');
const msgEl = panel.querySelector('[data-bot-msg]');
const liveEl = panel.querySelector('[data-bot-live]');
const optsEl = panel.querySelector('[data-bot-opts]');
const form = panel.querySelector('[data-bot-form]');
const input = form.querySelector('input');

const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const avatarCanvas = panel.querySelector('[data-bot-avatar]');
const avatar = avatarCanvas ? createPixelCoach(avatarCanvas, { cx: 32, width: 64, pose: 'stand' }) : null;
// El coach "habla": el avatar mueve las manos y el coach de la esquina gesticula.
const coachTalks = () => {
  document.dispatchEvent(new CustomEvent('coach:talk'));
  if (!avatar || reduceMotion) return;
  createTimeline({ defaults: { onUpdate: avatar.render } })
    .add(avatar.state, { ...COACH_POSES.clapOpen, duration: 120 })
    .add(avatar.state, { ...COACH_POSES.clapShut, duration: 110 })
    .add(avatar.state, { ...COACH_POSES.clapOpen, duration: 120 })
    .add(avatar.state, { ...COACH_POSES.stand, duration: 200 });
};
const byId = Object.fromEntries(TEMAS.map((t) => [t.id, t]));
let lastFocus = null;
let typing = null;


/* ---------- Texto letra por letra (~600 ms, saltable con clic) ---------- */
const finishTyping = (text) => {
  if (typing) { typing.pause(); typing = null; }
  msgEl.textContent = text;
  msgEl.classList.remove('is-typing');
};
const say = (text) => {
  liveEl.textContent = text; // lector de pantalla: texto completo de una vez
  coachTalks();
  if (reduceMotion) { finishTyping(text); return; }
  if (typing) typing.pause();
  msgEl.classList.add('is-typing');
  msgEl.textContent = '';
  msgEl.onclick = () => finishTyping(text);
  typing = createTimer({
    duration: 600,
    onUpdate: (self) => { msgEl.textContent = text.slice(0, Math.ceil(text.length * self.progress)); },
    onComplete: () => finishTyping(text),
  });
};

/* ---------- Opciones ---------- */
const optButton = (label, onClick, mod = '') => {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = `bot__opt ${mod}`.trim();
  b.textContent = label;
  b.addEventListener('click', onClick);
  return b;
};
const coachLink = (tema) => {
  const a = document.createElement('a');
  a.className = 'bot__opt bot__opt--wa';
  a.href = waLink(MENSAJES.bot(tema));
  a.target = '_blank';
  a.rel = 'noopener';
  a.textContent = 'Hablar con el coach';
  return a;
};
const render = (nodes) => {
  optsEl.replaceChildren(...nodes);
  optsEl.scrollTop = 0;
  const first = optsEl.querySelector('button, a');
  if (first) first.focus({ preventScroll: true });
};

const menu = () => {
  say(SALUDO);
  render(TEMAS.map((t) => optButton(t.label, () => answer(t))));
};
const answer = (t) => {
  say(t.respuesta);
  render([
    ...t.relacionados.map((id) => optButton(byId[id].label, () => answer(byId[id]))),
    coachLink(t.tema),
    optButton('Volver al menú', menu, 'bot__opt--back'),
  ]);
};

/* ---------- Búsqueda por palabras clave ---------- */
const normalize = (s) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9ñ\s]/g, ' ').trim();
const escape = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const search = (q) => {
  const text = ` ${normalize(q)} `;
  let best = null;
  let bestScore = 0;
  TEMAS.forEach((t) => {
    const score = t.keywords.reduce((acc, kw) => acc + (new RegExp(`\\b${escape(kw)}`).test(text) ? kw.length : 0), 0);
    if (score > bestScore) { best = t; bestScore = score; }
  });
  return best;
};
form.addEventListener('submit', (e) => {
  e.preventDefault();
  const q = input.value.trim();
  if (!q) return;
  const t = search(q);
  input.value = '';
  if (t) { answer(t); return; }
  say(NO_ENCONTRADO);
  render([coachLink(q), optButton('Volver al menú', menu, 'bot__opt--back')]);
});

/* ---------- Abrir / cerrar + foco atrapado ---------- */
const focusables = () => [...panel.querySelectorAll('button:not([disabled]), a[href], input')].filter((el) => el.offsetParent !== null);

const open = () => {
  lastFocus = document.activeElement;
  panel.hidden = false;
  openers().forEach((o) => o.setAttribute('aria-expanded', 'true'));
  document.dispatchEvent(new CustomEvent('coach:chat', { detail: true }));
  if (window.matchMedia('(max-width: 479px)').matches) document.body.style.overflow = 'hidden';
  menu();
};
const close = () => {
  if (typing) { typing.pause(); typing = null; }
  panel.hidden = true;
  openers().forEach((o) => o.setAttribute('aria-expanded', 'false'));
  document.dispatchEvent(new CustomEvent('coach:chat', { detail: false }));
  document.body.style.overflow = '';
  (lastFocus || openBtn).focus();
};

document.addEventListener('click', (e) => { if (e.target.closest('[data-bot-open]')) (panel.hidden ? open() : close()); });
closeBtn.addEventListener('click', close);
panel.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') { e.preventDefault(); close(); return; }
  if (e.key !== 'Tab') return;
  const f = focusables();
  if (!f.length) return;
  const first = f[0];
  const last = f[f.length - 1];
  if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
  else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
});
