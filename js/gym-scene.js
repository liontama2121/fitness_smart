// Fondo vivo: gimnasio en pixel art "profesional" dibujado en <canvas> a baja resolución.
// Técnicas: rampas de 3 tonos + contorno en todo, degradados con tramado Bayer, piso en perspectiva,
// parallax (la pared se mueve más lento que el piso) y capas estáticas pre-renderizadas.
// Lo que se mueve (gente, cinta, remo, saco, trineo, luces de la ciudad, reloj) se dibuja en cada cuadro.
import { createTimer } from './vendor/anime.esm.min.js';

const W = 640;        // ancho del mundo
const H = 122;        // alto del mundo
const FLOOR = 98;     // línea del piso
const WALL_PARALLAX = 0.6;
const OUT = '#0a0a0d';
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

// Rampas [sombra, base, luz]
const R = {
  wall: ['#2c2a31', '#37343d', '#433f4a'], pillar: ['#1f1d24', '#2e2b34', '#46424e'],
  slat: ['#3e2a1a', '#5e412b', '#80603f'], metal: ['#3a3a43', '#62626e', '#9c9ca8'],
  steel: ['#7a7a84', '#b9b9c2', '#ecebf0'], black: ['#08080a', '#16161a', '#2c2c33'],
  rubber: ['#111114', '#1a1a1f', '#24242a'], gold: ['#8a6a22', '#D4A537', '#F2C94C'],
  white: ['#b0aca2', '#e6e2d8', '#ffffff'], wood: ['#6a4a2a', '#8e6a3e', '#b48a56'],
  red: ['#8e2a22', '#d2463a', '#f07a6a'], blue: ['#1f4a8a', '#3a7bd5', '#7ab0ff'],
  green: ['#1f6a3e', '#3fae6a', '#7ad69a'], yellow: ['#a07c10', '#f2c230', '#ffe27a'],
  pink: ['#8a2a5a', '#e05a9a', '#ff9ac6'], orange: ['#a04a1a', '#f08a3c', '#ffb87a'],
  purple: ['#4a2a7a', '#8a5cc9', '#b89aea'], teal: ['#1a6a6a', '#2fb3b3', '#7ae0e0'],
  turf: ['#1d5a32', '#2a7a44', '#3a9a58'], leather: ['#4a2e1c', '#6a4430', '#8c6046'],
  skinA: ['#8a5434', '#c2845a', '#e0a679'], skinB: ['#3e2414', '#6e4226', '#925c38'],
  skinC: ['#a8704a', '#dcae84', '#f4d0aa'], hair: ['#0e0a06', '#22160e', '#3e2a1b'],
  hairB: ['#5a3a1a', '#8a5a2a', '#b07a3a'], sky: ['#10223e', '#1a3458', '#284c78'],
  glass: ['#34404c', '#4a5866', '#6a7a8a'], pot: ['#7a3a1e', '#b8653a', '#d4874e'],
};

// Fuente 3x5 para letrero y reloj
const FONT = {
  F: '111100110100100', I: '111010010010111', T: '111010010010010', N: '101111111111101',
  E: '111100110100111', S: '111100111001111', U: '101101101101111', D: '110101101101110',
  O: '111101101101111', ' ': '000000000000000', ':': '000010000010000',
  0: '111101101101111', 1: '010110010010111', 2: '111001111100111', 3: '111001111001111',
  4: '101101111001001', 5: '111100111001111', 6: '111100111101111', 7: '111001001001001',
  8: '111101111101111', 9: '111101111001111',
};

/* ---------- Utilidades de dibujo (coordenadas del mundo) ---------- */
const fill = (c, x, y, w, h, col) => { c.fillStyle = col; c.fillRect(Math.round(x), Math.round(y), w, h); };
// Caja sombreada con contorno: luz arriba-izquierda, sombra abajo-derecha
const box = (c, x, y, w, h, ramp, outline = true) => {
  x = Math.round(x); y = Math.round(y);
  if (outline) fill(c, x - 1, y - 1, w + 2, h + 2, OUT);
  fill(c, x, y, w, h, ramp[1]);
  if (h > 2) fill(c, x, y, w, 1, ramp[2]);
  if (w > 2) fill(c, x, y, 1, h, ramp[2]);
  if (h > 2) fill(c, x, y + h - 1, w, 1, ramp[0]);
  if (w > 2) fill(c, x + w - 1, y, 1, h, ramp[0]);
};
const dith = (c, x, y, w, h, col, a) => {
  c.fillStyle = col;
  x = Math.round(x); y = Math.round(y);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    if (BAYER[((y + j) & 3) * 4 + ((x + i) & 3)] / 16 < a) c.fillRect(x + i, y + j, 1, 1);
  }
};
const text = (c, str, x, y, col) => {
  c.fillStyle = col;
  [...str].forEach((ch, i) => {
    const g = FONT[ch];
    if (!g) return;
    for (let p = 0; p < 15; p++) if (g[p] === '1') c.fillRect(x + i * 4 + (p % 3), y + Math.floor(p / 3), 1, 1);
  });
};
const shadow = (c, x, w) => dith(c, x, FLOOR, w, 3, '#000000', 0.5);
// Generador pseudoaleatorio fijo (texturas estables)
const rng = (seed) => () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };

/* ---------- Capa estática: pared, techo, ventanas ---------- */
function buildWall() {
  const cv = document.createElement('canvas');
  cv.width = W; cv.height = H;
  const c = cv.getContext('2d');
  const rand = rng(7);
  // concreto con textura
  fill(c, 0, 0, W, FLOOR, R.wall[1]);
  for (let i = 0; i < W * FLOOR * 0.04; i++) {
    fill(c, Math.floor(rand() * W), Math.floor(rand() * FLOOR), 1, 1, rand() > 0.5 ? R.wall[0] : R.wall[2]);
  }
  // juntas de paneles de concreto
  for (let x = 0; x < W; x += 48) fill(c, x, 10, 1, FLOOR - 28, R.wall[0]);
  fill(c, 0, 52, W, 1, R.wall[0]);
  // zona de listones de madera detrás del letrero
  fill(c, 300, 10, 100, FLOOR - 28, R.slat[0]);
  for (let x = 301; x < 400; x += 4) box(c, x, 11, 3, FLOOR - 30, R.slat, false);
  // columnas
  [0, 140, 252, 412, 560, 636].forEach((x) => {
    box(c, x - 4, 9, 8, FLOOR - 9, R.pillar);
    dith(c, x + 4, 9, 3, FLOOR - 9, '#000000', 0.35);
  });
  // zócalo de caucho + franja dorada de marca
  box(c, 0, FLOOR - 16, W, 16, R.black, false);
  fill(c, 0, FLOOR - 16, W, 1, R.black[2]);
  box(c, 0, FLOOR - 19, W, 3, R.gold, false);
  // techo, vigas y riel de luces
  fill(c, 0, 0, W, 9, '#16151a');
  for (let x = 0; x < W; x += 32) box(c, x, 0, 4, 8, R.pillar, false);
  box(c, 0, 8, W, 2, R.metal, false);
  // sombra ambiental arriba (tramado)
  for (let y = 10; y < 34; y++) fill(c, 0, y, W, 1, `rgba(0, 0, 0, ${(0.4 * (1 - (y - 10) / 24)).toFixed(3)})`);
  // ventanas con ciudad
  [88, 486].forEach((wx, wi) => {
    box(c, wx - 2, 14, 54, 34, R.metal);
    for (let y = 15; y < 47; y++) {
      const t = (y - 15) / 32;
      fill(c, wx - 1, y, 52, 1, t < 0.35 ? R.sky[0] : t < 0.7 ? R.sky[1] : R.sky[2]);
    }
    const r2 = rng(30 + wi);
    for (let i = 0; i < 10; i++) fill(c, wx + Math.floor(r2() * 50), 16 + Math.floor(r2() * 10), 1, 1, '#cfe0ff');
    for (let b = 0; b < 9; b++) {
      const bh = 6 + Math.floor(r2() * 10);
      fill(c, wx - 1 + b * 6, 47 - bh - 6, 6, bh + 6, '#1a2c48');
    }
    for (let b = 0; b < 7; b++) {
      const bh = 8 + Math.floor(r2() * 12);
      const bx = wx + b * 7 + Math.floor(r2() * 3);
      fill(c, bx, 47 - bh, 6, bh, '#0d1626');
      for (let y = 47 - bh + 2; y < 45; y += 3) for (let x = bx + 1; x < bx + 5; x += 2) if (r2() > 0.55) fill(c, x, y, 1, 1, '#f2c94c');
    }
    box(c, wx + 24, 15, 2, 32, R.metal, false);
    for (let i = 0; i < 12; i++) dith(c, wx + 4 + i, 16 + i * 2, 2, 2, '#ffffff', 0.18);
    box(c, wx - 3, 48, 56, 2, R.metal);
  });
  // espejo
  box(c, 146, 16, 72, 64, R.metal);
  for (let y = 17; y < 79; y++) fill(c, 147, y, 70, 1, y < 40 ? R.glass[2] : y < 62 ? R.glass[1] : R.glass[0]);
  fill(c, 147, 17, 70, 62, 'rgba(0, 0, 0, 0.12)');
  for (let i = 0; i < 20; i++) fill(c, 160 + i, 20 + i * 3, 2, 3, 'rgba(255, 255, 255, 0.06)');
  // letrero iluminado sobre los listones
  fill(c, 312, 14, 76, 22, 'rgba(242, 201, 76, 0.10)'); fill(c, 315, 16, 70, 18, 'rgba(242, 201, 76, 0.08)');
  box(c, 318, 18, 64, 13, R.black);
  fill(c, 318, 18, 64, 1, R.gold[1]); fill(c, 318, 30, 64, 1, R.gold[0]);
  text(c, 'FITNESS STUDIO', 322, 22, '#F2C94C');
  // póster
  box(c, 226, 50, 22, 28, R.white);
  box(c, 228, 52, 18, 24, R.blue, false);
  box(c, 232, 55, 10, 9, R.yellow, false);
  fill(c, 236, 57, 2, 6, R.red[1]);
  fill(c, 230, 70, 14, 2, R.white[2]);
  // diana de wall ball
  box(c, 604, 30, 14, 14, R.red); fill(c, 606, 32, 10, 10, '#ffffff'); fill(c, 608, 34, 6, 6, R.red[1]); fill(c, 610, 36, 2, 2, '#ffffff');
  // marco del reloj
  box(c, 452, 16, 25, 11, R.black);
  // lámparas y conos de luz (tramado)
  for (let x = 20; x < W; x += 64) {
    box(c, x - 4, 9, 9, 3, R.metal);
    fill(c, x - 3, 12, 7, 1, '#fffbe8');
    for (let y = 13; y < FLOOR; y++) {
      const t = (y - 13) / (FLOOR - 13);
      const half = Math.round(4 + t * 22);
      fill(c, x - half, y, half * 2, 1, `rgba(255, 242, 204, ${(0.16 * (1 - t * 0.7)).toFixed(3)})`);
      fill(c, x - Math.round(half * 0.45), y, Math.round(half * 0.9), 1, `rgba(255, 248, 225, ${(0.08 * (1 - t)).toFixed(3)})`);
    }
  }
  return cv;
}

/* ---------- Capa estática: piso y equipos fijos (fondo transparente) ---------- */
function buildFloor() {
  const cv = document.createElement('canvas');
  cv.width = W; cv.height = H;
  const c = cv.getContext('2d');
  // piso de caucho en perspectiva
  fill(c, 0, FLOOR, W, H - FLOOR, R.rubber[1]);
  [FLOOR + 3, FLOOR + 7, FLOOR + 12, FLOOR + 18].forEach((y) => fill(c, 0, y, W, 1, R.rubber[0]));
  for (let k = -24; k <= 24; k++) {
    const xt = 320 + k * 14, xb = 320 + k * 30;
    for (let y = FLOOR; y < H; y++) {
      const t = (y - FLOOR) / (H - FLOOR);
      fill(c, xt + (xb - xt) * t, y, 1, 1, R.rubber[0]);
    }
  }
  dith(c, 0, FLOOR, W, 3, '#000000', 0.5);
  fill(c, 0, FLOOR, W, 1, R.black[0]);
  for (let x = 20; x < W; x += 64) { fill(c, x - 18, FLOOR + 4, 36, 6, 'rgba(255, 242, 204, 0.07)'); fill(c, x - 10, FLOOR + 5, 20, 4, 'rgba(255, 242, 204, 0.07)'); }
  // plataforma de levantamiento bajo el rack
  shadow(c, 26, 66);
  box(c, 28, FLOOR - 2, 62, 4, R.black);
  box(c, 42, FLOOR - 2, 34, 4, R.wood, false);
  // carril de césped del trineo
  box(c, 466, FLOOR + 6, 160, 16, R.turf);
  for (let x = 470; x < 624; x += 2) if ((x >> 1) % 3) fill(c, x, FLOOR + 7, 1, 1, R.turf[2]);
  fill(c, 466, FLOOR + 13, 160, 1, '#e6e2d8');
  for (let x = 490; x < 620; x += 30) fill(c, x, FLOOR + 7, 1, 14, '#e6e2d8');
  // colchonetas
  box(c, 110, FLOOR + 3, 34, 6, R.blue);
  box(c, 148, FLOOR + 3, 34, 6, R.green);
  // árbol de discos
  shadow(c, 6, 22);
  box(c, 16, FLOOR - 32, 3, 32, R.metal); box(c, 10, FLOOR - 2, 15, 2, R.metal);
  [[9, FLOOR - 28, 9, R.blue], [21, FLOOR - 28, 9, R.green], [8, FLOOR - 15, 12, R.red], [21, FLOOR - 15, 12, R.yellow]]
    .forEach(([px, py, h, ramp]) => box(c, px, py, 3, h, ramp));
  // rack de sentadilla
  box(c, 40, FLOOR - 64, 3, 62, R.metal); box(c, 75, FLOOR - 64, 3, 62, R.metal);
  box(c, 40, FLOOR - 64, 38, 3, R.metal);
  for (let y = FLOOR - 58; y < FLOOR - 6; y += 4) { fill(c, 41, y, 1, 1, OUT); fill(c, 76, y, 1, 1, OUT); }
  box(c, 43, FLOOR - 40, 3, 2, R.steel); box(c, 72, FLOOR - 40, 3, 2, R.steel);
  // banco
  shadow(c, 148, 34);
  box(c, 152, FLOOR - 7, 2, 7, R.metal); box(c, 176, FLOOR - 7, 2, 7, R.metal);
  box(c, 150, FLOOR - 10, 30, 3, R.black);
  box(c, 151, FLOOR - 24, 2, 14, R.metal); box(c, 149, FLOOR - 24, 6, 1, R.steel);
  // rack de mancuernas
  shadow(c, 196, 46);
  box(c, 199, FLOOR - 26, 2, 26, R.metal); box(c, 237, FLOOR - 26, 2, 26, R.metal);
  box(c, 198, FLOOR - 26, 42, 2, R.metal); box(c, 198, FLOOR - 12, 42, 2, R.metal);
  [R.red, R.blue, R.green, R.yellow, R.pink, R.orange].forEach((ramp, i) => {
    box(c, 202 + i * 6, FLOOR - 31, 4, 4, ramp); box(c, 202 + i * 6, FLOOR - 18, 5, 5, ramp);
  });
  // caminadora
  shadow(c, 258, 58);
  box(c, 262, FLOOR - 7, 52, 7, R.black);
  box(c, 307, FLOOR - 32, 3, 25, R.metal);
  box(c, 302, FLOOR - 35, 12, 6, R.black);
  // remo
  shadow(c, 326, 56);
  box(c, 330, FLOOR - 5, 46, 2, R.metal);
  box(c, 371, FLOOR - 16, 8, 16, R.black);
  fill(c, 373, FLOOR - 14, 4, 4, R.metal[1]);
  // estructura de dominadas
  shadow(c, 388, 38);
  box(c, 392, FLOOR - 62, 3, 62, R.metal); box(c, 421, FLOOR - 62, 3, 62, R.metal);
  box(c, 391, FLOOR - 62, 34, 3, R.steel);
  // cuerda del saco
  fill(c, 441, 10, 1, 51, R.metal[2]);
  // cajones pliométricos y kettlebells
  shadow(c, 556, 46);
  box(c, 560, FLOOR - 18, 20, 18, R.wood); box(c, 582, FLOOR - 12, 16, 12, R.wood);
  fill(c, 566, FLOOR - 12, 8, 1, R.wood[0]); fill(c, 586, FLOOR - 8, 8, 1, R.wood[0]);
  [R.pink, R.blue, R.yellow, R.green, R.orange].forEach((ramp, i) => {
    box(c, 600 + i * 6, FLOOR - 5, 4, 5, ramp);
    fill(c, 600 + i * 6, FLOOR - 7, 4, 1, R.metal[1]);
  });
  return cv;
}

/* ---------- Personas (vista lateral, miran a la derecha) ---------- */
function personParts(x, y, pose, f, P) {
  const { skin, shirt, hair, pants = R.black, shoes = R.white } = P;
  const parts = [];
  const add = (px, py, w, h, ramp) => parts.push([px, py, w, h, ramp]);
  const head = (hx, hy) => { add(hx, hy, 5, 5, skin); add(hx, hy - 1, 5, 2, hair); };
  switch (pose) {
    case 'run': {
      const k = f % 4, bob = k % 2 ? -1 : 0;
      head(x - 2, y - 20 + bob);
      add(x - 2, y - 15 + bob, 5, 8, shirt);
      if (k === 0) { add(x + 1, y - 7, 2, 6, pants); add(x + 3, y - 2, 3, 2, shoes); add(x - 4, y - 7, 2, 4, pants); add(x - 6, y - 5, 2, 2, shoes); add(x + 3, y - 14, 2, 4, skin); add(x - 4, y - 13, 2, 4, skin); }
      else if (k === 2) { add(x - 4, y - 7, 2, 6, pants); add(x - 3, y - 2, 3, 2, shoes); add(x + 1, y - 7, 2, 4, pants); add(x + 3, y - 5, 2, 2, shoes); add(x - 4, y - 14, 2, 4, skin); add(x + 3, y - 13, 2, 4, skin); }
      else { add(x - 1, y - 7 + bob, 3, 6, pants); add(x, y - 2, 4, 2, shoes); add(x + 2, y - 13 + bob, 2, 4, skin); }
      break;
    }
    case 'squat': {
      const d = [0, 2, 4, 2][f % 4];
      head(x - 1, y - 21 + d);
      add(x - 2, y - 16 + d, 5, 8, shirt);
      add(x - 2, y - 8 + d, 5, 8 - d, pants);
      if (d) add(x - 2, y - 8 + d, 7, 3, pants);
      add(x, y - 2, 4, 2, shoes);
      add(x - 5, y - 21 + d, 8, 8, R.red); add(x - 2, y - 18 + d, 2, 2, R.steel);
      break;
    }
    case 'hang': {
      const up = [0, 2, 4, 2][f % 4];
      head(x - 2, y - 20 - up);
      add(x - 2, y - 15 - up, 5, 8, shirt);
      add(x - 1, y - 7 - up, 3, 7, pants);
      add(x - 3, y - 26 - up, 2, 6 + up, skin); add(x + 2, y - 26 - up, 2, 6 + up, skin);
      break;
    }
    case 'row': {
      const k = [0, 2, 4, 2][f % 4];
      head(x - 2 - k / 2, y - 17);
      add(x - 2 - k / 2, y - 12, 5, 7, shirt);
      add(x - 2 - k / 2, y - 5, 11 - k, 3, pants);
      add(x + 2, y - 10, 7 - k, 2, skin);
      break;
    }
    case 'push': {
      const k = f % 2;
      head(x + 2, y - 17);
      add(x - 2, y - 13, 6, 4, shirt); add(x - 4, y - 11, 5, 4, shirt);
      add(x + 3, y - 12, 5, 2, skin);
      add(x - 4, y - 7, 2, 7 - k, pants); add(x - 7 + k * 2, y - 5, 2, 5, pants);
      add(x - 4, y - 1, 3, 1, shoes);
      break;
    }
    case 'swing': {
      const k = [0, 1, 2, 1][f % 4];
      const dip = k === 0 ? 2 : 0;
      head(x - 2, y - 20 + dip);
      add(x - 2, y - 15 + dip, 5, 8, shirt);
      add(x - 2, y - 7, 5, 6, pants); add(x - 1, y - 1, 4, 1, shoes);
      const kx = [x + 1, x + 4, x + 7][k], ky = [y - 5, y - 10, y - 16][k];
      add(x + 2, y - 12 + dip, Math.max(2, kx - x - 1), 2, skin);
      add(kx, ky, 4, 4, R.orange);
      break;
    }
    case 'punch': {
      const hit = f % 4 === 1;
      head(x - 2, y - 20);
      add(x - 2, y - 15, 5, 8, shirt);
      add(x - 2, y - 7, 2, 6, pants); add(x + 1, y - 7, 2, 6, pants);
      add(x - 2, y - 1, 3, 1, shoes); add(x + 1, y - 1, 3, 1, shoes);
      add(x + 3, y - 14, hit ? 6 : 3, 3, R.red);
      break;
    }
    case 'bench': {
      const bp = [0, 2, 4, 2][Math.floor(f / 1.5) % 4];
      add(x, y - 13, 5, 4, skin); add(x, y - 14, 2, 4, hair);
      add(x + 5, y - 13, 11, 3, shirt);
      add(x + 16, y - 13, 8, 3, pants); add(x + 22, y - 11, 3, 10, pants); add(x + 22, y - 1, 4, 1, shoes);
      add(x + 7, y - 20 + bp, 2, 7 - bp, skin);
      add(x + 4, y - 27 + bp, 8, 8, R.blue); add(x + 7, y - 24 + bp, 2, 2, R.steel);
      break;
    }
    default: {
      head(x - 2, y - 20);
      add(x - 2, y - 15, 5, 8, shirt);
      add(x - 2, y - 7, 2, 6, pants); add(x + 1, y - 7, 2, 6, pants);
      add(x - 2, y - 1, 3, 1, shoes); add(x + 1, y - 1, 3, 1, shoes);
      add(x + 3, y - 15, 2, 7, skin);
    }
  }
  return parts;
}
const drawPerson = (c, x, y, pose, f, P) => {
  const parts = personParts(x, y, pose, f, P);
  parts.forEach(([px, py, w, h]) => fill(c, px - 1, py - 1, w + 2, h + 2, OUT));
  parts.forEach(([px, py, w, h, ramp]) => box(c, px, py, w, h, ramp, false));
  const hd = parts[0];
  if (pose !== 'bench') fill(c, hd[0] + 3, hd[1] + 2, 1, 1, OUT);
};

/* ---------- Escena ---------- */
export function startGymScene(canvas) {
  const ctx = canvas.getContext('2d', { alpha: false });
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const wall = buildWall();
  const floor = buildFloor();
  let vw = 320;
  let camX = 0;

  const resize = () => {
    const scale = window.innerHeight / H;
    vw = Math.min(W, Math.max(60, Math.round(window.innerWidth / scale)));
    canvas.width = vw;
    canvas.height = H;
    ctx.imageSmoothingEnabled = false;
  };

  const PEOPLE = {
    a: { skin: R.skinB, shirt: R.red, hair: R.hair },
    b: { skin: R.skinC, shirt: R.blue, hair: R.hairB },
    c: { skin: R.skinA, shirt: R.green, hair: R.hair },
    d: { skin: R.skinB, shirt: R.orange, hair: R.hair },
    e: { skin: R.skinC, shirt: R.purple, hair: R.hair, pants: R.blue },
    f: { skin: R.skinA, shirt: R.white, hair: R.hairB },
    g: { skin: R.skinB, shirt: R.teal, hair: R.hair },
    h: { skin: R.skinC, shirt: R.yellow, hair: R.hairB },
  };

  const dynamicWall = (c, t) => {
    [88, 486].forEach((wx, wi) => {
      for (let i = 0; i < 6; i++) {
        if ((Math.floor(t / 900) + i * 3 + wi) % 4 === 0) fill(c, wx + 3 + i * 8, 34 + (i % 3) * 3, 1, 1, '#fff3c4');
      }
    });
    const sh = (t / 35) % 170 - 50;
    if (sh > -10 && sh < 70) for (let i = 0; i < 14; i++) dith(c, 147 + sh + i * 0.5, 17 + i * 4, 4, 4, '#ffffff', 0.35);
    const now = new Date();
    const hh = String(now.getHours()).padStart(2, '0');
    const mm = String(now.getMinutes()).padStart(2, '0');
    text(c, `${hh}${Math.floor(t / 500) % 2 ? ':' : ' '}${mm}`, 454, 19, '#F2C94C');
    if (Math.floor(t / 90) % 41 < 2) fill(c, 273, 12, 7, 1, '#5a5446');
  };

  const dynamicFloor = (c, t, f) => {
    drawPerson(c, 58, FLOOR - 2, 'squat', f, PEOPLE.a);
    drawPerson(c, 152, FLOOR - 1, 'bench', f, PEOPLE.e);
    const belt = Math.floor(t / 40) % 6;
    for (let x = 264 + belt; x < 312; x += 6) fill(c, x, FLOOR - 7, 2, 1, R.black[2]);
    fill(c, 303, FLOOR - 34, 10, 4, '#2a8ad0');
    fill(c, 304 + (Math.floor(t / 300) % 7), FLOOR - 33, 2, 2, '#bfefff');
    drawPerson(c, 287, FLOOR - 7, 'run', f, PEOPLE.f);
    const seat = [0, 2, 4, 2][f % 4];
    box(c, 338 + seat, FLOOR - 7, 6, 2, R.black);
    drawPerson(c, 345 + seat, FLOOR - 4, 'row', f, PEOPLE.c);
    drawPerson(c, 408, FLOOR - 34, 'hang', Math.floor(f / 2), PEOPLE.h);
    const sway = Math.round(Math.sin(t / 380) * 2);
    box(c, 437 + sway, 61, 9, 26, R.leather);
    fill(c, 437 + sway, 66, 9, 1, OUT); fill(c, 437 + sway, 82, 9, 1, OUT);
    drawPerson(c, 428, FLOOR, 'punch', f, PEOPLE.b);
    const lap = (t / 22) % 240;
    const sx = 476 + (lap < 120 ? lap : 240 - lap);
    box(c, sx + 8, FLOOR + 17, 15, 3, R.metal);
    box(c, sx + 10, FLOOR + 9, 11, 5, R.black);
    box(c, sx + 11, FLOOR + 5, 9, 4, R.red);
    box(c, sx + 7, FLOOR + 4, 2, 13, R.steel);
    drawPerson(c, sx, FLOOR + 20, 'push', Math.floor(t / 160), PEOPLE.d);
    drawPerson(c, 622, FLOOR, 'swing', f, PEOPLE.g);
    const walk = (t / 55) % 520;
    const wx = 90 + (walk < 260 ? walk : 520 - walk);
    if (wx < 440) drawPerson(c, wx, FLOOR + 12, 'run', Math.floor(t / 140), PEOPLE.b);
    [[244, 0], [552, 1], [128, 2]].forEach(([px, k]) => {
      const s = Math.round(Math.sin(t / 700 + k));
      shadow(c, px - 2, 12);
      box(c, px, FLOOR - 8, 8, 8, R.pot);
      box(c, px + 1 + s, FLOOR - 17, 6, 9, R.green);
      box(c, px - 2 + s, FLOOR - 14, 3, 4, R.green);
      box(c, px + 7 + s, FLOOR - 15, 3, 5, R.green);
    });
    [[44, FLOOR - 62], [393, FLOOR - 61], [16, FLOOR - 31], [308, FLOOR - 31], [150, FLOOR - 24]].forEach(([x, y], i) => {
      const k = Math.floor(t / 120 + i * 9) % 26;
      if (k === 0 || k === 2) fill(c, x, y, 1, 1, '#ffffff');
      if (k === 1) { fill(c, x, y - 1, 1, 3, '#ffffff'); fill(c, x - 1, y, 3, 1, '#ffffff'); }
    });
  };

  const draw = (t) => {
    const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    const target = (window.scrollY / max) * (W - vw);
    camX += (target - camX) * 0.18;
    const f = Math.floor(t / 170);
    ctx.setTransform(1, 0, 0, 1, -Math.round(camX * WALL_PARALLAX), 0);
    ctx.drawImage(wall, 0, 0);
    dynamicWall(ctx, t);
    ctx.setTransform(1, 0, 0, 1, -Math.round(camX), 0);
    ctx.drawImage(floor, 0, 0);
    dynamicFloor(ctx, t, f);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
  };

  resize();
  window.addEventListener('resize', resize);
  const start = performance.now();
  if (reduce) {
    draw(0);
    window.addEventListener('resize', () => draw(0));
    return null;
  }
  return createTimer({
    frameRate: 15,
    loop: true,
    duration: 1000,
    onUpdate: () => { if (!document.hidden) draw(performance.now() - start); },
  });
}
