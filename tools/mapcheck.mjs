import puppeteer from 'puppeteer-core';
const b = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: 'new' });
const p = await b.newPage(); await p.setViewport({ width: 1280, height: 860 });
await p.goto('http://localhost:5173/#ubicacion', { waitUntil: 'networkidle0' });
await new Promise(r => setTimeout(r, 5000));
const el = await p.$('.map'); await el.screenshot({ path: 'tools/_map.png' });
console.log(p.frames().map(f => f.url()).join('\n'));
await b.close();
