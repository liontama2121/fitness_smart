// El coach baja a la esquina de la pantalla y explica cada sección de la página mientras se recorre.
// Usa el mismo sprite pixel del entrenador del hero (js/pixel-coach.js), en un lienzo angosto.
import { animate, createTimeline, createTimer, steps } from './vendor/anime.esm.min.js';
import { createPixelCoach, COACH_POSES } from './pixel-coach.js';

const guide = document.querySelector('[data-cguide]');
const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
// En teléfono el coach no flota: explica dentro de cada sección para no tapar botones ni texto.
const mobile = window.matchMedia('(max-width: 767px)').matches;

// Solo información del cliente. pose = pose final; loop = movimiento que repite.
const STEPS = {
  planes: { pose: 'pointR', text: 'Elige cuántos días quieres entrenar: de 2 a 5 por semana. Y tu primera clase es gratis.' },
  entrenamiento: { pose: 'clapOpen', loop: 'clap', text: 'Así es cada clase: 60 a 90 minutos, en grupos de máximo 14 personas, y yo te acompaño todo el tiempo.' },
  progreso: { pose: 'thumb', text: 'Medimos tu punto de partida con bioimpedancia y ves tu avance en la app Elevva.' },
  hibrido: { pose: 'pointR', text: 'Fuerza, resistencia y running en un solo programa. También preparamos para Hyrox.' },
  fama: { pose: 'thumb', text: 'Nuestros atletas compiten a nivel nacional y han clasificado a mundiales.' },
  historia: { pose: 'cross', loop: 'breathe', text: 'Desde 2016 acompañamos a cientos de personas. Esta es nuestra historia.' },
  coach: { pose: 'thumb', text: '17 años de experiencia y certificado en metodología Hyrox. Mira mi formación.' },
  cortesia: { pose: 'clapOpen', loop: 'clap', text: 'Tu primera clase es gratis y dura 60 minutos. Agéndala por WhatsApp con un día de anticipación.' },
  ubicacion: { pose: 'pointR', text: 'Estamos en Fontibón (Belén). Clases de lunes a viernes, en la mañana y en la tarde.' },
  continuar: { pose: 'thumb', loop: 'jump', text: '¿Listo? Escríbenos y empieza a subir de nivel.' },
};


const makeLoops = (C) => ({
  clap: () => createTimeline({ loop: true, defaults: { onUpdate: C.render } })
    .add(C.state, { ...COACH_POSES.clapOpen, duration: 170 })
    .add(C.state, { ...COACH_POSES.clapShut, duration: 140 })
    .add(C.state, { ...COACH_POSES.clapOpen, duration: 170 })
    .add(C.state, { ...COACH_POSES.clapShut, duration: 140 })
    .add(C.state, { bob: 0, duration: 900 }),
  breathe: () => createTimeline({ loop: true, defaults: { onUpdate: C.render, ease: 'inOutSine' } })
    .add(C.state, { bob: -1, duration: 900 })
    .add(C.state, { bob: 0, duration: 900 }),
  jump: () => createTimeline({ loop: true, defaults: { onUpdate: C.render } })
    .add(C.state, { bob: -6, ll: 0.5, rl: 0.5, duration: 220, ease: 'outQuad' })
    .add(C.state, { bob: 0, ll: 0, rl: 0, duration: 220, ease: 'inQuad' })
    .add(C.state, { bob: 0, duration: 700 }),
});

/* ---------- Teléfono: nota del coach dentro de cada sección ---------- */
if (mobile) {
  if (guide) guide.remove();
  document.querySelectorAll('main section[data-section]').forEach((sec) => {
    const step = STEPS[sec.dataset.section];
    const title = sec.querySelector('h2');
    if (!step || !title) return;
    const note = document.createElement('aside');
    note.className = 'cnote';
    note.setAttribute('aria-label', 'El coach explica esta sección');
    note.innerHTML = `<canvas class="cnote__coach" width="64" height="124" aria-hidden="true"></canvas>
      <div class="nes-balloon from-left cnote__text">
        <p>${step.text}</p>
        <button type="button" class="nes-btn is-warning btn btn--sm cnote__ask" aria-haspopup="dialog" aria-controls="bot" data-bot-open>Pregúntame</button>
      </div>`;
    title.insertAdjacentElement('afterend', note);
    let C = null;
    let loops = null;
    let loop = null;
    // El sprite se crea solo cuando la sección está por aparecer (menos trabajo al cargar)
    const lazy = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      lazy.disconnect();
      C = createPixelCoach(note.querySelector('canvas'), { cx: 32, width: 64, pose: 'stand' });
      if (reduce) { C.set(step.pose, { cx: 32 }); return; }
      loops = makeLoops(C);
      watch.observe(note);
    }, { rootMargin: '300px 0px' });
    lazy.observe(note);
    const watch = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) {
        C.pose(step.pose, 260).then(() => { if (step.loop && !loop) loop = loops[step.loop](); });
        animate(note.querySelector('.cnote__text'), { scale: [0.8, 1], opacity: [0, 1], duration: 360, ease: steps(5) });
      } else if (loop) { loop.pause(); loop = null; C.set('stand', { cx: 32 }); }
    }, { threshold: 0.6 });
  });
}

/* ---------- Computador: el coach baja a la esquina y explica al recorrer ---------- */
if (guide && !mobile) {
  const C = createPixelCoach(guide.querySelector('[data-cguide-canvas]'), { cx: -24, width: 64 });
  const balloon = guide.querySelector('[data-cguide-balloon]');
  const textEl = guide.querySelector('[data-cguide-text]');
  const toggle = guide.querySelector('[data-cguide-toggle]');
  const hideBtn = guide.querySelector('[data-cguide-hide]');
  const SPOT = 32;   // centro del coach dentro de su lienzo de 64 px

  const LOOPS = makeLoops(C);

  let loop = null;
  let typer = null;
  let current = null;
  let pending = null;
  let visible = false;
  let entering = false;
  let quietTimer = null;
  const stopLoop = () => { if (loop) { loop.pause(); loop = null; } };

  const typeText = (text) => {
    if (typer) typer.pause();
    if (reduce) { textEl.textContent = text; return; }
    textEl.textContent = '';
    typer = createTimer({
      duration: Math.min(700, text.length * 9),
      onUpdate: (self) => { textEl.textContent = text.slice(0, Math.ceil(text.length * self.progress)); },
      onComplete: () => { textEl.textContent = text; },
    });
  };

  const go = (id) => {
    const step = STEPS[id];
    if (!step || id === current) return;
    current = id;
    stopLoop();
    if (reduce) { C.set(step.pose, { cx: SPOT }); textEl.textContent = step.text; return; }
    C.pose(step.pose, 260).then(() => { if (current === id && step.loop) loop = LOOPS[step.loop](); });
    if (!guide.classList.contains('is-min')) animate(balloon, { scale: [0.7, 1], opacity: [0, 1], duration: 360, ease: steps(5) });
    typeText(step.text);
    // En el celular el globo se aparta solo para no tapar el contenido; vuelve en la siguiente sección.
    clearTimeout(quietTimer);
    balloon.style.opacity = '';
    if (window.innerWidth < 768) quietTimer = setTimeout(() => { if (current === id) animate(balloon, { opacity: 0, duration: 300, ease: steps(4) }); }, 6000);
  };

  // El coach "baja" a la esquina cuando se sale del hero, y se va al volver.
  const show = () => {
    if (visible) return;
    visible = true;
    guide.classList.add('is-on');
    current = null;
    if (reduce) { C.set('cross', { cx: SPOT }); if (pending) go(pending); return; }
    entering = true;
    balloon.style.opacity = '0';
    animate(guide, { translateY: [60, 0], opacity: [0, 1], duration: 450, ease: steps(6) });
    C.set('stand', { cx: -24 });
    C.walkTo(SPOT, 550).then(() => { entering = false; if (visible && pending) go(pending); });
  };
  const hide = () => {
    if (!visible) return;
    visible = false;
    stopLoop();
    if (reduce) { guide.classList.remove('is-on'); return; }
    C.walkTo(-28, 450).then(() => { if (!visible) guide.classList.remove('is-on'); });
  };

  const hero = document.getElementById('inicio');
  new IntersectionObserver(([e]) => (e.isIntersecting ? hide() : show()), { threshold: 0.2 }).observe(hero);

  const sectionIO = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (!e.isIntersecting) return;
      pending = e.target.dataset.section;
      if (visible && !entering) go(pending);
    });
  }, { rootMargin: '-40% 0px -55% 0px' });
  document.querySelectorAll('main section[data-section]').forEach((s) => { if (s.id !== 'inicio') sectionIO.observe(s); });

  // Cuando el chat responde, el coach de la esquina gesticula
  document.addEventListener('coach:talk', () => {
    if (!visible || reduce) return;
    stopLoop();
    C.pose('pointR', 160).then(() => C.pose('thumb', 220));
  });

  // Mientras el chat está abierto, el globo del coach se esconde
  document.addEventListener('coach:chat', (e) => guide.classList.toggle('is-chat', e.detail));

  // Mostrar / ocultar el globo
  const setMin = (min) => {
    guide.classList.toggle('is-min', min);
    toggle.setAttribute('aria-label', min ? 'Mostrar la explicación del coach' : 'Ocultar la explicación del coach');
    if (!min && !reduce) animate(balloon, { scale: [0.7, 1], opacity: [0, 1], duration: 360, ease: steps(5) });
  };
  hideBtn.addEventListener('click', () => { setMin(true); toggle.focus(); });
  toggle.addEventListener('click', () => setMin(!guide.classList.contains('is-min')));
}
