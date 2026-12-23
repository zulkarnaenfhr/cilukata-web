// Lembar kontak: menata beberapa gambar berdampingan dalam satu PNG, untuk memeriksa hasil dengan mata.
// Pemakaian: node --experimental-websocket tools/video/lembar.mjs <keluar.png> <kolom> <lebar-kotak> <gambar...>
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { bukaChrome, tidur } from './chrome.mjs';

const [keluar, kolom, lebar, ...gambar] = process.argv.slice(2);
const html = `${keluar}.html`;
fs.writeFileSync(html, `<body style="margin:0;background:#555;display:grid;grid-template-columns:repeat(${kolom},${lebar}px);gap:8px;padding:8px;font:14px sans-serif;color:#fff">${gambar.map((g) => `<div><img src="${pathToFileURL(path.resolve(g)).href}" style="width:100%;display:block">${path.basename(g)}</div>`).join('')}</body>`);
const chrome = await bukaChrome({ lebar: Number(kolom) * (Number(lebar) + 8) + 8, tinggi: 900, skala: 1 });
await chrome.kirim('Page.navigate', { url: pathToFileURL(path.resolve(html)).href });
await tidur(1500);
const { contentSize } = await chrome.kirim('Page.getLayoutMetrics');
const { data } = await chrome.kirim('Page.captureScreenshot', { format: 'png', captureBeyondViewport: true, clip: { x: 0, y: 0, width: contentSize.width, height: contentSize.height, scale: 1 } });
fs.writeFileSync(keluar, Buffer.from(data, 'base64'));
fs.rmSync(html);
await chrome.tutup();
process.exit(0);
