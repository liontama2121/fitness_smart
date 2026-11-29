// Entrenador en pixel art (vista frontal) inspirado en Bladimir, el coach real:
// degradado alto con pompadour negro, cejas gruesas, candado, arete de cruz, buzo cuello tortuga negro y cadena dorada.
// Entra caminando, felicita al atleta y se va a la esquina.
// Misma técnica que js/pixel-athlete.js: búfer de materiales + sombreado de 3 tonos + contornos.
// El lienzo es más ancho que el del atleta (212 px) para que pueda entrar desde fuera de cuadro.
// Parámetros de pose (x relativas al centro del entrenador, y absolutas):
//   lex/ley, lhx/lhy = codo y mano izquierdos;  rex/rey, rhx/rhy = codo y mano derechos
//   ll / rl = cuánto levanta la pierna izquierda / derecha (0..1);  bob = rebote vertical al caminar
import { animate, createTimeline } from './vendor/anime.esm.min.js';

export const CW = 212;
const H = 124;
const GROUND = 116;

export const COACH_POSES = {
  stand:    { lex: -15, ley: 65, lhx: -14, lhy: 79, rex: 15, rey: 65, rhx: 14, rhy: 79, ll: 0, rl: 0, bob: 0 },
  walkA:    { lex: -15, ley: 65, lhx: -12, lhy: 77, rex: 15, rey: 66, rhx: 16, rhy: 80, ll: 0.9, rl: 0, bob: -1 },
  walkB:    { lex: -15, ley: 66, lhx: -16, lhy: 80, rex: 15, rey: 65, rhx: 12, rhy: 77, ll: 0, rl: 0.9, bob: -1 },
  clapOpen: { lex: -17, ley: 62, lhx: -9, lhy: 55, rex: 17, rey: 62, rhx: 9, rhy: 55, ll: 0, rl: 0, bob: 0 },
  clapShut: { lex: -14, ley: 62, lhx: -2, lhy: 56, rex: 14, rey: 62, rhx: 2, rhy: 56, ll: 0, rl: 0, bob: 0 },
  thumb:    { lex: -19, ley: 55, lhx: -22, lhy: 41, rex: 18, rey: 67, rhx: 11, rhy: 75, ll: 0, rl: 0, bob: 0 },
  point:    { lex: -22, ley: 56, lhx: -31, lhy: 53, rex: 18, rey: 67, rhx: 11, rhy: 75, ll: 0, rl: 0, bob: 0 },
  cross:    { lex: -14, ley: 64, lhx: 9, lhy: 62, rex: 14, rey: 64, rhx: -9, rhy: 63, ll: 0, rl: 0, bob: 0 },
  pointR:   { lex: -18, ley: 67, lhx: -11, lhy: 75, rex: 22, rey: 56, rhx: 30, rhy: 52, ll: 0, rl: 0, bob: 0 },
};

const SKIN = ['#7e4e2e', '#ac7848', '#cc9666'];   // trigueño / canela cálido
const MAT = {
  1: SKIN, 3: SKIN, 4: SKIN, 16: SKIN,                 // brazos, cuello, cabeza, manos
  5: ['#111115', '#212129', '#383844'],                // buzo cuello tortuga negro
  6: ['#0a0a0c', '#18181c', '#2e2e35'],                // pantalón negro
  7: ['#0a0a0c', '#18181c', '#34343c'],                // tenis negros
  8: ['#c8c4ba', '#f3efe6', '#ffffff'],                // suela blanca
  10: ['#07050a', '#16110d', '#30261d'],               // pelo negro (pompadour)
  11: ['#8a6a22', '#D4A537', '#F2C94C'],               // acentos dorados
  12: ['#6c5c52', '#8a796c', '#a69486'],               // lados rapados (degradado, más claro y grisáceo)
  13: ['#1a1a20', '#2c2c36', '#4a4a58'],               // mangas (un tono más claro para que se lean los brazos)
};
const SKIN_IDS = new Set([1, 3, 4, 16]);
const hex = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const RAMPS = Object.fromEntries(Object.entries(MAT).map(([k, v]) => [k, v.map(hex)]));
const OUT = hex('#0B0B0C');
const OUTS = hex('#2a1a12');

export function createPixelCoach(canvas, { cx = 240, pose = 'stand', width = 212 } = {}) {
  const CW = width;   // ancho del lienzo (212 en el hero, angosto en la esquina)
  canvas.width = CW;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  const img = ctx.createImageData(CW, H);
  const buf = new Uint8Array(CW * H);
  const tmp = document.createElement('canvas');
  tmp.width = CW; tmp.height = H;
  const state = { ...COACH_POSES[pose], cx, alpha: 1 };

  const at = (x, y) => (x < 0 || y < 0 || x >= CW || y >= H ? 0 : buf[y * CW + x]);
  let bx0 = CW, bx1 = -1, by0 = H, by1 = -1;
  const put = (x, y, id) => {
    if (x >= 0 && y >= 0 && x < CW && y < H) {
      buf[y * CW + x] = id;
      if (x < bx0) bx0 = x; if (x > bx1) bx1 = x; if (y < by0) by0 = y; if (y > by1) by1 = y;
    }
  };
  let CX = cx;
  const capsule = (x0, y0, r0, x1, y1, r1, id) => {
    x0 += CX; x1 += CX;
    const minX = Math.floor(Math.min(x0 - r0, x1 - r1)), maxX = Math.ceil(Math.max(x0 + r0, x1 + r1));
    const minY = Math.floor(Math.min(y0 - r0, y1 - r1)), maxY = Math.ceil(Math.max(y0 + r0, y1 + r1));
    const dx = x1 - x0, dy = y1 - y0, len2 = dx * dx + dy * dy || 1;
    for (let y = minY; y <= maxY; y++) for (let x = minX; x <= maxX; x++) {
      const px = x + 0.5, py = y + 0.5;
      const t = Math.max(0, Math.min(1, ((px - x0) * dx + (py - y0) * dy) / len2));
      const ex = x0 + dx * t - px, ey = y0 + dy * t - py, r = r0 + (r1 - r0) * t;
      if (ex * ex + ey * ey <= r * r) put(x, y, id);
    }
  };
  const circle = (x, y, r, id) => capsule(x, y, r, x, y, r, id);
  const poly = (pts, id) => {
    const P = pts.map(([x, y]) => [x + CX, y]);
    const ys = P.map((p) => p[1]);
    for (let y = Math.floor(Math.min(...ys)); y <= Math.ceil(Math.max(...ys)); y++) {
      const cy = y + 0.5, xs = [];
      for (let i = 0; i < P.length; i++) {
        const [ax, ay] = P[i], [bx, by] = P[(i + 1) % P.length];
        if ((ay <= cy && by > cy) || (by <= cy && ay > cy)) xs.push(ax + ((cy - ay) / (by - ay)) * (bx - ax));
      }
      xs.sort((a, b) => a - b);
      for (let k = 0; k + 1 < xs.length; k += 2) for (let x = Math.ceil(xs[k] - 0.5); x <= Math.floor(xs[k + 1] - 0.5); x++) put(x, y, id);
    }
  };
  const rect = (x, y, w, h, id) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) put(Math.round(CX + x) + i, Math.round(y) + j, id); };

  const build = (s) => {
    buf.fill(0);
    bx0 = CW; bx1 = -1; by0 = H; by1 = -1;
    const b = s.bob;
    const hipY = 78 + b, shY = 51 + b, headY = 42 + b, ankleY = GROUND - 4;
    // piernas con pantalón (levantan al caminar)
    for (const [sx, lift] of [[-1, s.ll], [1, s.rl]]) {
      const kx = sx * 7.5, ky = hipY + (ankleY - hipY) * 0.5 - lift * 5;
      const ax = sx * 8.5, ay = ankleY - lift * 7;
      capsule(sx * 5.5, hipY + 2, 5.6, kx, ky, 4.4, 6);
      capsule(kx, ky, 4.4, ax, ay, 3.6, 6);
      capsule(ax - sx, ay + 1.5, 2.8, ax + sx * 3.5, ay + 1.8, 2.6, 7);
      rect(ax - (sx < 0 ? 6 : 2), ay + 3, 9, 1, 8);
    }
    poly([[-10, hipY - 2], [10, hipY - 2], [11, hipY + 5], [-11, hipY + 5]], 6);
    // torso con buzo cuello tortuga negro
    poly([[-3.5, shY - 4], [3.5, shY - 4], [13, shY + 2], [-13, shY + 2]], 5);
    poly([[-13.5, shY + 1], [13.5, shY + 1], [12.5, shY + 10], [10.5, hipY], [-10.5, hipY], [-12.5, shY + 10]], 5);
    // brazos
    const arm = (shx, ex, ey, hx, hy) => {
      circle(shx, shY + 3, 5, 13);                     // hombro
      capsule(shx, shY + 3, 4.2, ex, ey, 3.4, 13);     // manga larga
      capsule(ex, ey, 3.4, hx, hy, 2.9, 13);
      circle(hx, hy, 2.9, 16);                         // mano
    };
    arm(-12.5, s.lex, s.ley + b, s.lhx, s.lhy + b);
    arm(12.5, s.rex, s.rey + b, s.rhx, s.rhy + b);
    // cabeza y orejas
    circle(-6.6, headY + 0.8, 1.6, 4); circle(6.6, headY + 0.8, 1.6, 4);
    circle(0, headY, 6.4, 4);
    // degradado alto: lados casi rapados (más claros y grisáceos que la piel)
    for (let y = Math.floor(headY - 7); y <= headY + 0; y++) for (let x = -8; x <= 8; x++) {
      if (at(CX + x, y) === 4 && (Math.abs(x) >= 5 || y <= headY - 5)) put(CX + x, y, 12);
    }
    // pompadour corto: volumen arriba, peinado hacia atrás, flequillo con línea recta marcada
    poly([[-5.6, headY - 4.5], [-6.2, headY - 8], [-4.6, headY - 11.2], [-1.5, headY - 13.2], [2.8, headY - 13.2], [5.2, headY - 11.6], [6.2, headY - 8], [5.6, headY - 4.5]], 10);
    // cuello tortuga negro (cubre el cuello hasta la mandíbula)
    rect(-4.5, headY + 5, 9, Math.max(1, shY - headY - 4), 5);
    rect(-5, shY - 2, 10, 2, 5);
    return { hipY, shY, headY };
  };

  const shade = () => {
    const d = img.data;
    d.fill(0);
    const ya = Math.max(0, by0 - 1), yb = Math.min(H - 1, by1 + 1);
    const xa = Math.max(0, bx0 - 1), xb = Math.min(CW - 1, bx1 + 1);
    for (let y = ya; y <= yb; y++) for (let x = xa; x <= xb; x++) {
      const m = buf[y * CW + x], o = (y * CW + x) * 4;
      if (m) {
        const up = at(x, y - 1), left = at(x - 1, y), down = at(x, y + 1), right = at(x + 1, y);
        let tone = 1;
        if (up !== m || left !== m) tone = 2;
        else if (down !== m || right !== m || at(x + 2, y) !== m) tone = 0;
        let c = RAMPS[m][tone];
        if ((right && right !== m && !(SKIN_IDS.has(right) && SKIN_IDS.has(m))) || (down && down !== m)) c = c.map((v) => Math.round(v * ((m === 13 || right === 13 || down === 13) ? 0.35 : 0.74)));
        d[o] = c[0]; d[o + 1] = c[1]; d[o + 2] = c[2]; d[o + 3] = 255;
      } else {
        const n = [at(x - 1, y), at(x + 1, y), at(x, y - 1), at(x, y + 1)].find((v) => v);
        if (n) { const c = SKIN_IDS.has(n) ? OUTS : OUT; d[o] = c[0]; d[o + 1] = c[1]; d[o + 2] = c[2]; d[o + 3] = 255; }
      }
    }
  };

  const dot = (x, y, c) => { ctx.fillStyle = c; ctx.fillRect(Math.round(CX + x), Math.round(y), 1, 1); };
  const details = (g) => {
    const hy = Math.round(g.headY);
    // peinado: brillo y líneas peinadas hacia atrás + línea del flequillo marcada
    dot(-3, hy - 12, '#4a3a2c'); dot(-2, hy - 12, '#4a3a2c'); dot(1, hy - 12, '#3a2e24');
    dot(-4, hy - 9, '#2e241c'); dot(-1, hy - 10, '#2e241c'); dot(2, hy - 9, '#2e241c'); dot(4, hy - 8, '#2e241c');
    for (let x = -5; x <= 5; x++) dot(x, hy - 5, '#07050a');
    // cejas negras gruesas y rectas
    for (const x of [-4, -3, -2, 2, 3, 4]) dot(x, hy - 2, '#0e0a08');
    for (const x of [-4, -3, 3, 4]) dot(x, hy - 1, '#0e0a08');
    // ojos café oscuro, mirada seria
    dot(-3, hy + 0, '#efe4d4'); dot(-2, hy + 0, '#3a2214');
    dot(2, hy + 0, '#3a2214'); dot(3, hy + 0, '#efe4d4');
    // nariz
    dot(0, hy + 2, '#7e4e2e'); dot(1, hy + 2, '#7e4e2e');
    // bigote fino + boca cerrada (sin sonrisa) + candado en el mentón
    for (const x of [-2, -1, 0, 1, 2]) dot(x, hy + 3, '#120c08');
    for (const x of [-1, 0, 1]) dot(x, hy + 4, '#4a2616');
    dot(-2, hy + 4, '#120c08'); dot(2, hy + 4, '#120c08');
    dot(-2, hy + 5, '#120c08'); dot(2, hy + 5, '#120c08');
    for (const x of [-1, 0, 1]) dot(x, hy + 5, '#120c08');
    dot(0, hy + 6, '#120c08');
    // sombra leve en las mejillas
    dot(-5, hy + 2, '#9a6a42'); dot(5, hy + 2, '#9a6a42');
    // arete: cruz pequeña colgando del lóbulo (con brillo para que se lea sobre fondo oscuro)
    dot(-7, hy + 3, '#1a1a1f'); dot(-7, hy + 4, '#1a1a1f'); dot(-7, hy + 5, '#1a1a1f'); dot(-8, hy + 4, '#1a1a1f'); dot(-6, hy + 4, '#1a1a1f');
    dot(-7, hy + 3, '#9a9aa6'); dot(-8, hy + 4, '#6e6e78');
    // cadena dorada en el pecho
    const sy = Math.round(g.shY);
    for (let i = 0; i < 7; i++) {
      if (i % 2 === 0) { dot(-4 + i * 0.55, sy + 1 + i, '#D4A537'); dot(4 - i * 0.55, sy + 1 + i, '#D4A537'); }
      else { dot(-4 + i * 0.55, sy + 1 + i, '#F2C94C'); dot(4 - i * 0.55, sy + 1 + i, '#F2C94C'); }
    }
    ctx.fillStyle = '#D4A537'; ctx.fillRect(Math.round(CX - 1), sy + 8, 2, 3);
    ctx.fillStyle = '#F2C94C'; ctx.fillRect(Math.round(CX - 1), sy + 8, 1, 1);
    // acento dorado: borde del cuello tortuga y pequeño logo en el pecho
    ctx.fillStyle = '#D4A537';
    ctx.fillRect(Math.round(CX - 4), sy - 2, 8, 1);
    ctx.fillRect(Math.round(CX + 6), sy + 6, 3, 3);
    ctx.fillStyle = '#212129'; ctx.fillRect(Math.round(CX + 7), sy + 7, 1, 1);
  };

  let lastDraw = 0;
  let pendingDraw = null;
  function render() {
    const now = performance.now();
    if (now - lastDraw >= 40) { lastDraw = now; draw(); return; }
    if (!pendingDraw) pendingDraw = setTimeout(() => { pendingDraw = null; lastDraw = performance.now(); draw(); }, 40 - (now - lastDraw));
  }
  function draw() {
    const s = state;
    CX = Math.round(s.cx);
    ctx.clearRect(0, 0, CW, H);
    if (s.alpha <= 0) return;
    ctx.fillStyle = 'rgba(11,11,12,.35)';
    ctx.fillRect(CX - 16, GROUND, 32, 3);
    const g = build(s);
    shade();
    tmp.getContext('2d').putImageData(img, 0, 0);
    ctx.globalAlpha = s.alpha;
    ctx.drawImage(tmp, 0, 0);
    details(g);
    ctx.globalAlpha = 1;
  }

  /** Va a una pose; devuelve una promesa que se cumple al terminar. */
  const pose2 = (name, duration = 300, ease = 'inOutQuad') => new Promise((res) => {
    animate(state, { ...COACH_POSES[name], duration, ease, onUpdate: render, onComplete: res });
  });
  /** Camina hasta x (coordenadas del lienzo del entrenador). */
  const walkTo = (x, duration) => new Promise((res) => {
    const legs = createTimeline({ loop: true, defaults: { duration: 120, ease: 'inOutSine', onUpdate: render } })
      .add(state, { ...COACH_POSES.walkA })
      .add(state, { ...COACH_POSES.walkB });
    animate(state, {
      cx: x, duration, ease: 'linear', onUpdate: render,
      onComplete: () => { legs.pause(); pose2('stand', 200).then(res); },
    });
  });
  const set = (name, extra = {}) => { Object.assign(state, COACH_POSES[name], extra); render(); };

  render();
  return { el: canvas, state, render, pose: pose2, walkTo, set };
}
