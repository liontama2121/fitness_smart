// Vectoriza el logo original con potrace y genera versiones hueso/oro/negro + favicons.
import potrace from 'potrace';
import sharp from 'sharp';
import fs from 'node:fs/promises';

const SRC = 'assets/img/logo-original.jpg';
const trace = (opts) => new Promise((res, rej) =>
  potrace.trace(SRC, opts, (e, svg) => (e ? rej(e) : res(svg))));

const base = { threshold: 128, turdSize: 4, optTolerance: 0.15, alphaMax: 0.9, turnPolicy: potrace.Potrace.TURNPOLICY_MINORITY };
const colors = { hueso: '#F3EFE6', oro: '#D4A537', negro: '#0B0B0C' };

for (const [name, color] of Object.entries(colors)) {
  let svg = await trace({ ...base, color, background: 'transparent' });
  svg = svg.replace('<svg ', '<svg role="img" aria-label="Fitness Studio" ');
  await fs.writeFile(`assets/img/logo-${name}.svg`, svg);
}

// Diff de fidelidad: rasteriza el SVG negro sobre blanco y compara con el original.
const { width, height } = await sharp(SRC).metadata();
const ref = await sharp(SRC).greyscale().threshold(128).raw().toBuffer();
const svgBuf = await fs.readFile('assets/img/logo-negro.svg');
const out = await sharp(svgBuf).resize(width, height).flatten({ background: '#ffffff' }).greyscale().threshold(128).raw().toBuffer();
let diff = 0; for (let i = 0; i < ref.length; i++) if (ref[i] !== out[i]) diff++;
console.log(`size ${width}x${height}, pixel diff ${(diff / ref.length * 100).toFixed(3)}%`);

// Favicon: el disco (la "O" de STUDIO) recortado, en oro sobre negro.
const disc = { left: 1166, top: 553, width: 280, height: 280 };
const goldSvg = await fs.readFile('assets/img/logo-oro.svg');
const big = await sharp(goldSvg).resize(width, height).png().toBuffer();
const discPng = await sharp(big).extract(disc).resize(200, 200).png().toBuffer();
const icon256 = await sharp({ create: { width: 256, height: 256, channels: 4, background: '#0B0B0C' } })
  .composite([{ input: discPng, top: 28, left: 28 }]).png().toBuffer();
const icon = (size) => sharp(icon256).resize(size, size).png();
await icon(32).toFile('assets/icons/favicon-32.png');
await icon(180).toFile('assets/icons/apple-touch-icon.png');
await icon(512).toFile('assets/icons/icon-512.png');

// OG image 1200x630: logo hueso centrado sobre negro.
const ogLogo = await sharp(await fs.readFile('assets/img/logo-hueso.svg')).resize(900).png().toBuffer();
const meta = await sharp(ogLogo).metadata();
await sharp({ create: { width: 1200, height: 630, channels: 4, background: '#0B0B0C' } })
  .composite([{ input: ogLogo, top: Math.round((630 - meta.height) / 2), left: 150 }])
  .jpeg({ quality: 82 }).toFile('assets/img/og-image.jpg');
// Preview para revisión visual
await sharp(svgBuf).resize(800).flatten({ background: '#ffffff' }).png().toFile('tools/_preview-negro.png');
console.log('ok');
