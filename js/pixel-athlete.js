// Atleta de frente en pixel art "profesional", animado con anime.js.
// Técnica: las formas se rasterizan en un búfer de materiales (una id por parte del cuerpo);
// luego un paso de sombreado aplica rampas de 3 tonos con luz desde arriba-izquierda,
// contorno interno entre partes y contorno externo (sel-out), y al final se pintan los detalles.
//
// Parámetros de pose:
//   d     = profundidad de sentadilla (0 de pie, 1 abajo)
//   lean  = inclinación del torso hacia adelante (en vista frontal acorta el torso)
//   barY  = altura de la barra;  grip = media distancia entre manos
//   elbX  = media distancia entre codos;  elbY = codos hacia abajo respecto al punto medio
//   disc  = radio del disco dorado;  alpha = opacidad del atleta
import { animate } from './vendor/anime.esm.min.js';

export const W = 132;
export const H = 124;
const GROUND = 116;
const CX = 66;

export const POSES = {
  stand:     { d: 0,    lean: 0,    barY: 84,  grip: 16, elbX: 17, elbY: 0 },
  deadStart: { d: 0.8,  lean: 1,    barY: 103, grip: 19, elbX: 19, elbY: 0 },
  hang:      { d: 0.06, lean: 0.1,  barY: 82,  grip: 16, elbX: 17, elbY: 0 },
  rack:      { d: 0.05, lean: 0,    barY: 56,  grip: 15, elbX: 19, elbY: 11 },
  dip:       { d: 0.28, lean: 0.05, barY: 60,  grip: 15, elbX: 19, elbY: 11 },
  overhead:  { d: 0,    lean: 0,    barY: 20,  grip: 21, elbX: 19, elbY: 0 },
  frontSquat:{ d: 1,    lean: 0.2,  barY: 74,  grip: 15, elbX: 20, elbY: 11 },
  ohSquat:   { d: 1,    lean: 0.1,  barY: 38,  grip: 22, elbX: 21, elbY: 0 },
};

// Materiales: [sombra, base, luz]
const SKIN = ['#9a5e3a', '#c98a5e', '#e8b07f'];
const MAT = {
  1: SKIN, 2: SKIN, 3: SKIN, 4: SKIN, 16: SKIN,      // brazos, piernas, torso, cabeza, puños
  5: ['#0c0c0f', '#1c1c22', '#33333c'],               // camiseta
  6: ['#a8a39a', '#e4e0d6', '#ffffff'],               // short blanco
  7: ['#0c0c0f', '#1c1c22', '#3a3a42'],               // tenis negros
  8: ['#c8c4ba', '#f3efe6', '#ffffff'],               // suela blanca
  9: ['#c8c4ba', '#f3efe6', '#ffffff'],               // medias
  10: ['#100a06', '#22160e', '#3e2a1b'],              // pelo
  11: ['#c8c4ba', '#f3efe6', '#ffffff'],              // vincha blanca
  12: ['#6e6e78', '#b9b9c2', '#f2f2f6'],              // barra
  13: ['#050506', '#141418', '#2c2c33'],              // disco grande
  14: ['#8a6a22', '#D4A537', '#F2C94C'],              // disco dorado / aro
  15: ['#55555e', '#8e8e98', '#c9c9d1'],              // collarín
};
const SKIN_IDS = new Set([1, 2, 3, 4, 16]);
const OUTLINE = '#0B0B0C';
const OUTLINE_SKIN = '#3a1f12';

export function createPixelAthlete(canvas, { pose = 'stand', disc = 55, gender: initialGender = 'm' } = {}) {
  let gender = initialGender;   // 'm' hombre, 'f' mujer
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  const img = ctx.createImageData(W, H);
  const buf = new Uint8Array(W * H);
  const state = { ...POSES[pose], disc, alpha: 1, bar: 1 };

  /* ---------- Rasterizado al búfer de materiales ---------- */
  const at = (x, y) => (x < 0 || y < 0 || x >= W || y >= H ? 0 : buf[y * W + x]);
  // Caja ocupada por la figura: el sombreado solo recorre esa zona (mucho menos trabajo por cuadro)
  let bx0 = W, bx1 = -1, by0 = H, by1 = -1;
  const put = (x, y, id) => {
    if (x >= 0 && y >= 0 && x < W && y < H) {
      buf[y * W + x] = id;
      if (x < bx0) bx0 = x; if (x > bx1) bx1 = x; if (y < by0) by0 = y; if (y > by1) by1 = y;
    }
  };
  // Cápsula ahusada de (x0,y0,r0) a (x1,y1,r1); coordenadas con x relativa al centro
  const capsule = (x0, y0, r0, x1, y1, r1, id) => {
    x0 += CX; x1 += CX;
    const minX = Math.floor(Math.min(x0 - r0, x1 - r1)), maxX = Math.ceil(Math.max(x0 + r0, x1 + r1));
    const minY = Math.floor(Math.min(y0 - r0, y1 - r1)), maxY = Math.ceil(Math.max(y0 + r0, y1 + r1));
    const dx = x1 - x0, dy = y1 - y0, len2 = dx * dx + dy * dy || 1;
    for (let y = minY; y <= maxY; y++) {
      for (let x = minX; x <= maxX; x++) {
        const px = x + 0.5, py = y + 0.5;
        const t = Math.max(0, Math.min(1, ((px - x0) * dx + (py - y0) * dy) / len2));
        const ex = x0 + dx * t - px, ey = y0 + dy * t - py;
        const r = r0 + (r1 - r0) * t;
        if (ex * ex + ey * ey <= r * r) put(x, y, id);
      }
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
      for (let k = 0; k + 1 < xs.length; k += 2) {
        for (let x = Math.ceil(xs[k] - 0.5); x <= Math.floor(xs[k + 1] - 0.5); x++) put(x, y, id);
      }
    }
  };
  const rect = (x, y, w, h, id) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) put(Math.round(CX + x) + i, Math.round(y) + j, id); };

  /* ---------- Geometría ---------- */
  const geom = (s) => {
    const hipY = GROUND - 38 * (1 - 0.45 * s.d);
    const torso = 27 * (1 - 0.38 * s.lean);
    const shY = hipY - torso;
    const ankleY = GROUND - 4;
    const kneeY = hipY + (ankleY - hipY) * 0.5;
    const kneeX = 8 + 9 * s.d;
    const headY = shY - 9 * (1 - 0.45 * s.lean);
    const shX = gender === 'f' ? 11 : 12.5;
    const elbMid = (shY + 3 + s.barY) / 2 + s.elbY;
    return { hipY, shY, ankleY, kneeY, kneeX, headY, shX, elbMid };
  };

  const buildBody = (s, g) => {
    buf.fill(0);
    bx0 = W; bx1 = -1; by0 = H; by1 = -1;
    // Piernas: muslo con cuádriceps, pantorrilla, media y tenis
    for (const sx of [-1, 1]) {
      const F = gender === 'f';
      const hx = sx * (F ? 6.8 : 6), kx = sx * g.kneeX, ax = sx * 10;
      capsule(hx, g.hipY + 2, F ? 6.4 : 6, kx, g.kneeY, 4, 2);
      circle(hx + (kx - hx) * 0.42 + sx * 0.8, g.hipY + 2 + (g.kneeY - g.hipY - 2) * 0.42, F ? 5.2 : 5.6, 2);
      capsule(kx, g.kneeY, 4.2, ax, g.ankleY, 2.6, 2);
      circle(kx + (ax - kx) * 0.3 + sx * 0.6, g.kneeY + (g.ankleY - g.kneeY) * 0.3, 4.3, 2);
      rect(ax - 2.5, g.ankleY - 1, 6, 2, 9);
      capsule(ax - sx * 1, GROUND - 2.5, 2.8, ax + sx * 3.5, GROUND - 2.2, 2.6, 7);
      rect(ax - (sx < 0 ? 6 : 2), GROUND - 1, 9, 1, 8);
    }
    // Short dorado (cubre la parte alta del muslo)
    const sk = g.kneeX * 0.55 + 6, sy = g.hipY + (g.kneeY - g.hipY) * 0.55 + 2;
    const hw = gender === 'f' ? 12 : 10.5;
    poly([[-hw, g.hipY - 1.5], [hw, g.hipY - 1.5], [sk + (gender === 'f' ? 2.5 : 1.5), sy - (gender === 'f' ? 2 : 0)], [1.5, g.hipY + 6], [-1.5, g.hipY + 6], [-sk - (gender === 'f' ? 2.5 : 1.5), sy - (gender === 'f' ? 2 : 0)]], 6);
    // Torso en V (piel) y trapecios
    if (gender === 'f') {
      // torso: cintura marcada y caderas
      poly([[-12, g.shY + 1], [12, g.shY + 1], [11.5, g.shY + 9], [8.2, g.hipY - 7], [10.5, g.hipY], [-10.5, g.hipY], [-8.2, g.hipY - 7], [-11.5, g.shY + 9]], 3);
      poly([[-3, g.shY - 4], [3, g.shY - 4], [11.5, g.shY + 2], [-11.5, g.shY + 2]], 3);
      // top deportivo negro (deja ver el abdomen)
      poly([[-7.5, g.shY - 0.5], [-4.5, g.shY - 0.5], [-2.5, g.shY + 4], [2.5, g.shY + 4], [4.5, g.shY - 0.5], [7.5, g.shY - 0.5],
        [11, g.shY + 7], [10, g.shY + 13], [-10, g.shY + 13], [-11, g.shY + 7]], 5);
    } else {
      poly([[-13.5, g.shY + 1], [13.5, g.shY + 1], [13, g.shY + 9], [9.5, g.hipY], [-9.5, g.hipY], [-13, g.shY + 9]], 3);
      poly([[-3.5, g.shY - 4], [3.5, g.shY - 4], [13, g.shY + 2], [-13, g.shY + 2]], 3);
      // Camiseta tipo musculosa (deja ver deltoides y trapecios)
      poly([[-8.5, g.shY - 0.5], [-4.5, g.shY - 0.5], [-3, g.shY + 3.5], [3, g.shY + 3.5], [4.5, g.shY - 0.5], [8.5, g.shY - 0.5],
        [12, g.shY + 8], [10.2, g.hipY - 6], [9.6, g.hipY + 0.5], [-9.6, g.hipY + 0.5], [-10.2, g.hipY - 6], [-12, g.shY + 8]], 5);
    }
    // Cuello, cabeza, orejas, pelo y vincha
    rect(-3, g.headY + 4, 6, Math.max(1, g.shY - g.headY - 3), 3);
    circle(-6.6, g.headY + 0.6, 1.6, 4);
    circle(6.6, g.headY + 0.6, 1.6, 4);
    circle(0, g.headY, 6.4, 4);
    for (let y = Math.floor(g.headY - 8); y <= g.headY - 4; y++) {
      for (let x = -7; x <= 7; x++) if (at(CX + x, y) === 4) put(CX + x, y, 10);
    }
    circle(0, g.headY - 5.4, 5.4, 10);
    rect(-6, g.headY - 5, 13, 2, 11);
    rect(-6, g.headY - 3, 1, 3, 10); rect(6, g.headY - 3, 1, 3, 10);
    if (gender === 'f') {
      rect(-7, g.headY - 3, 2, 7, 10); rect(6, g.headY - 3, 2, 7, 10);
      capsule(5, g.headY - 7, 2.6, 11, g.headY + 3, 1.8, 10);
      capsule(11, g.headY + 3, 1.8, 10, g.headY + 9, 1.2, 10);
    }
    // Brazos: deltoides, bíceps y antebrazos
    for (const sx of [-1, 1]) {
      const shx = sx * g.shX, shy = g.shY + 3;
      const ex = sx * s.elbX, ey = g.elbMid;
      const hx = sx * s.grip, hy = s.barY;
      const F = gender === 'f';
      capsule(shx, shy, F ? 3.4 : 3.9, ex, ey, F ? 2.7 : 3, 1);
      circle(shx + (ex - shx) * 0.45 + sx * 0.6, shy + (ey - shy) * 0.45, F ? 3.3 : 4, 1);
      circle(shx, shy, F ? 4 : 4.7, 1);
      capsule(ex, ey, F ? 2.9 : 3.3, hx, hy, F ? 2.3 : 2.6, 1);
    }
    // Barra, collarines y discos (vista frontal: discos de canto)
    const by = Math.round(s.barY);
    if (s.bar) rect(-49, by - 1, 98, 3, 12);
    if (s.bar) for (const sx of [-1, 1]) {
      rect(sx > 0 ? 27 : -30, by - 3, 3, 7, 15);
      rect(sx > 0 ? 31 : -40, by - 13, 9, 27, 13);
      rect(sx > 0 ? 41 : -45, by - 9, 4, 19, 14);
    }
    // Puños sobre la barra
    for (const sx of [-1, 1]) circle(sx * s.grip, s.barY + 0.5, 3.3, 16);
  };

  /* ---------- Paso de sombreado + contornos ---------- */
  const hex = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
  const RAMPS = Object.fromEntries(Object.entries(MAT).map(([k, v]) => [k, v.map(hex)]));
  const OUT = hex(OUTLINE), OUTS = hex(OUTLINE_SKIN);
  const shade = () => {
    const d = img.data;
    d.fill(0);
    const ya = Math.max(0, by0 - 1), yb = Math.min(H - 1, by1 + 1);
    const xa = Math.max(0, bx0 - 1), xb = Math.min(W - 1, bx1 + 1);
    for (let y = ya; y <= yb; y++) {
      for (let x = xa; x <= xb; x++) {
        const m = buf[y * W + x];
        const o = (y * W + x) * 4;
        if (m) {
          const up = at(x, y - 1), left = at(x - 1, y), down = at(x, y + 1), right = at(x + 1, y);
          let tone = 1;
          if (up !== m || left !== m) tone = 2;
          else if (down !== m || right !== m || at(x + 2, y) !== m || at(x, y + 2) === 0) tone = 0;
          // contorno interno entre partes diferentes (más oscuro)
          let c = RAMPS[m][tone];
          if ((right && right !== m && !(SKIN_IDS.has(right) && SKIN_IDS.has(m) && right !== 16 && m !== 16)) || (down && down !== m && m !== 16)) {
            c = c.map((v) => Math.round(v * 0.72));
          }
          d[o] = c[0]; d[o + 1] = c[1]; d[o + 2] = c[2]; d[o + 3] = 255;
        } else {
          // contorno externo: piel con marrón oscuro, lo demás negro
          const n = [at(x - 1, y), at(x + 1, y), at(x, y - 1), at(x, y + 1)].find((v) => v);
          if (n) {
            const c = SKIN_IDS.has(n) ? OUTS : OUT;
            d[o] = c[0]; d[o + 1] = c[1]; d[o + 2] = c[2]; d[o + 3] = 255;
          }
        }
      }
    }
  };

  /* ---------- Detalles a mano ---------- */
  const dot = (x, y, c) => { ctx.fillStyle = c; ctx.fillRect(Math.round(CX + x), Math.round(y), 1, 1); };
  const details = (s, g) => {
    const hy = Math.round(g.headY);
    // cara: cejas, ojos, nariz, boca
    dot(-3, hy - 2, '#22160e'); dot(-2, hy - 2, '#22160e'); dot(2, hy - 2, '#22160e'); dot(3, hy - 2, '#22160e');
    dot(-2, hy, '#120c08'); dot(2, hy, '#120c08');
    dot(-2, hy - 1, '#e8b07f'); dot(2, hy - 1, '#e8b07f');
    dot(1, hy + 1, '#9a5e3a'); dot(1, hy + 2, '#9a5e3a');
    dot(-1, hy + 4, '#7a3a24'); dot(0, hy + 4, '#7a3a24'); dot(1, hy + 4, '#7a3a24');
    dot(-4, hy + 2, '#d98a6a'); dot(4, hy + 2, '#d98a6a');
    if (gender === 'f') {
      // pestañas, labios y amarre dorado de la cola
      dot(-3, hy - 1, '#120c08'); dot(3, hy - 1, '#120c08');
      dot(-1, hy + 4, '#b5485a'); dot(0, hy + 4, '#c8566a'); dot(1, hy + 4, '#b5485a');
      dot(8, Math.round(g.headY - 1), '#D4A537'); dot(9, Math.round(g.headY - 1), '#D4A537');
      // definición del abdomen
      const ay = Math.round(g.shY + 15);
      ctx.fillStyle = 'rgba(122,62,36,.22)';
      ctx.fillRect(CX, ay, 1, Math.max(1, Math.round(g.hipY - 3 - ay)));
      ctx.fillRect(CX - 3, ay + 2, 2, 1); ctx.fillRect(CX + 2, ay + 2, 2, 1);
    }
    // detalle dorado en la vincha
    dot(0, Math.round(g.headY - 5), '#D4A537'); dot(1, Math.round(g.headY - 5), '#D4A537');
    // logo dorado en la camiseta (disco)
    const ly = Math.round(g.shY + 9);
    ctx.fillStyle = '#D4A537'; ctx.fillRect(CX - 2, ly, 4, 4);
    ctx.fillStyle = '#1c1c22'; ctx.fillRect(CX - 1, ly + 1, 2, 2);
    // definición de pectorales (sobre la camiseta)
    ctx.fillStyle = gender === 'f' ? 'rgba(0,0,0,0)' : 'rgba(0,0,0,.35)';
    ctx.fillRect(CX - 8, Math.round(g.shY + 14), 7, 1); ctx.fillRect(CX + 1, Math.round(g.shY + 14), 7, 1);
    // estriado de la barra
    const by = Math.round(s.barY);
    if (s.bar) for (let x = -24; x <= 24; x += 2) if (Math.abs(x) > 4 && Math.abs(x) !== Math.round(s.grip)) dot(x, by, '#7e7e88');
    // brillo en los discos
    if (s.bar) for (const sx of [-1, 1]) {
      ctx.fillStyle = '#3a3a42';
      ctx.fillRect(CX + (sx > 0 ? 32 : -39), by - 12, 1, 25);
      ctx.fillStyle = '#F2C94C';
      ctx.fillRect(CX + (sx > 0 ? 35 : -36), by - 12, 1, 25);
    }
    // franja dorada del short y de los tenis
    ctx.fillStyle = '#D4A537';
    const sy2 = Math.round(g.hipY - 1);
    ctx.fillRect(CX - 10, sy2, 21, 1);
    for (const sx of [-1, 1]) { dot(sx * 10 + sx * 2, GROUND - 3, '#D4A537'); dot(sx * 10 + sx * 3, GROUND - 3, '#D4A537'); }
  };

  /* ---------- Disco dorado del fondo con volumen ---------- */
  const fillCircle = (x, y, r, c) => {
    ctx.fillStyle = c;
    for (let dy = -r; dy <= r; dy++) {
      const half = Math.floor(Math.sqrt(r * r - dy * dy));
      ctx.fillRect(Math.round(CX + x - half), Math.round(y + dy), half * 2 + 1, 1);
    }
  };
  const drawDisc = (r) => {
    r = Math.round(r);
    if (r < 2) return;
    const cy = 62;
    fillCircle(0, cy, r, '#8a6a22');
    fillCircle(-2, cy - 2, r - 2, '#b48a28');
    fillCircle(-3, cy - 3, r - 4, '#D4A537');
    fillCircle(-Math.round(r * 0.25), cy - Math.round(r * 0.28), Math.round(r * 0.45), '#E2B845');
    fillCircle(-Math.round(r * 0.32), cy - Math.round(r * 0.36), Math.round(r * 0.22), '#F2C94C');
    const rr = Math.round(r * 0.86);
    ctx.fillStyle = '#9c7826';
    for (let a = 0; a < 360; a += 5) {
      const x = Math.round(Math.cos((a * Math.PI) / 180) * rr);
      const y = Math.round(Math.sin((a * Math.PI) / 180) * rr);
      ctx.fillRect(CX + x, cy + y, 2, 2);
    }
  };

  // El pixel art no necesita 60 fps: se dibuja como máximo cada 40 ms y siempre el último estado.
  let lastDraw = 0;
  let pendingDraw = null;
  function render() {
    const now = performance.now();
    if (now - lastDraw >= 40) { lastDraw = now; draw(); return; }
    if (!pendingDraw) pendingDraw = setTimeout(() => { pendingDraw = null; lastDraw = performance.now(); draw(); }, 40 - (now - lastDraw));
  }
  function draw() {
    const s = state;
    ctx.clearRect(0, 0, W, H);
    drawDisc(s.disc);
    if (s.alpha <= 0) return;
    const g = geom(s);
    // sombra en el piso
    ctx.fillStyle = 'rgba(11,11,12,.35)';
    ctx.fillRect(CX - 30, GROUND, 60, 3);
    ctx.fillRect(CX - 24, GROUND + 3, 48, 1);
    buildBody(s, g);
    shade();
    // la imagen se compone sobre el disco con un canvas intermedio (putImageData no mezcla alfa)
    tmp.getContext('2d').putImageData(img, 0, 0);
    ctx.globalAlpha = s.alpha;
    ctx.drawImage(tmp, 0, 0);
    details(s, g);
    ctx.globalAlpha = 1;
  }
  const tmp = document.createElement('canvas');
  tmp.width = W;
  tmp.height = H;

  const to = (name, opts = {}) => animate(state, { ...POSES[name], duration: 600, ease: 'inOutQuad', ...opts, onUpdate: render });
  const step = (tl, name, opts = {}, position) => tl.add(state, { ...POSES[name], duration: 600, ease: 'inOutQuad', ...opts, onUpdate: render }, position);
  const set = (name) => { Object.assign(state, POSES[name]); render(); };
  const setGender = (g) => { gender = g === 'f' ? 'f' : 'm'; render(); };
  const getGender = () => gender;

  render();
  return { el: canvas, state, render, to, step, set, setGender, getGender };
}
