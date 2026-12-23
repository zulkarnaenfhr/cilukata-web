// Gambar Instagram: carousel feed 1080x1350 (7 slide) dan Story 1080x1920 (3 gambar), bahasa Inggris. Memakai maskot
// dan latar video (gambar-anak.js) serta layar asli dari rekaman. Tidak mengunduh apa pun.
// Pemakaian: VIDEO_TMP=<folder rekaman> node --experimental-websocket tools/video/buat-ig.mjs
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { bukaChrome, tidur } from './chrome.mjs';
import { fotoPada } from './susun.mjs';
import { chip, daftar, geser, halaman, judul, kartu, layar, momo } from './ig-halaman.mjs';

const SINI = path.dirname(fileURLToPath(import.meta.url));
const folder = path.resolve(process.env.VIDEO_TMP ?? path.join(os.tmpdir(), 'cilukata-video-v4'));
const keluar = path.resolve(process.env.IG_KELUAR ?? path.join(SINI, '../../promosi/versi-4/instagram'));
const klip = Object.assign({}, ...['klip-anak.json', 'klip-callwrite.json', 'klip-v4.json'].map((f) => JSON.parse(fs.readFileSync(path.join(folder, f), 'utf8'))));
const foto = (nama, t) => {
  const src = fotoPada(klip[nama], t, folder);
  return src.startsWith('file:') || src.startsWith('data:') ? src : pathToFileURL(src).href;
};
const ALAMAT = 'cilukata-web.vercel.app';

const FEED = [
  ['01-cover', 'malam', judul('Can you', 'read this?', 80) + kartu('<span class="asia" style="font-size:330px">你好</span>', 420, 540) + momo(230, 1270, 250, 'berpikir') + '<div class="geser">swipe to find out ➜</div>'],
  ['02-hello', 'permen', judul('It says', 'Hello!', 80) + kartu('<span class="asia" style="font-size:230px">你好</span><span style="font-size:96px;color:var(--ungu)">nǐ hǎo</span>', 410, 500)
    + chip('Learn Mandarin, English, and Japanese', 960) + momo(540, 1300, 190) + geser()],
  ['03-video-call', 'langit', judul('Video Call', 'with Momo', 70) + layar(foto('panggilan', 25), 400, 640, 780, 0, -1.5) + chip('Scripted buddy, not a real person', 1188) + geser()],
  ['04-write', 'hutan', judul('Write it with', 'your finger', 70) + layar(foto('cwLihat', 3), 410, 800, 760, 175) + chip('Hanzi, kana, and kanji · stroke by stroke', 1188) + geser()],
  ['05-play', 'permen', judul('Short games,', 'real words', 70) + layar(foto('pelajaran', 29), 400, 640, 780, 40, 1.5) + chip('Win XP and keep your streak', 1188) + geser()],
  ['06-words', 'peta', judul('Built-in', 'dictionary', 70) + layar(foto('kamus', 8), 400, 640, 780, 0, -1.5) + chip('Word meanings include Indonesian', 1188) + geser()],
  ['07-play-now', 'malam', judul('Ready?', "Let's play!", 70) + daftar(['Free, with no ads', 'Grown-up signs in with Google', 'Open it in Safari or Chrome', 'Save it to your home screen'], 400)
    + `<div class="alamat" style="top:1010px">${ALAMAT}</div>` + momo(540, 1340, 150)],
];
// Story: zona aman 250 px atas dan 340 px bawah. Gambar 3 menyisakan ruang di bawah untuk stiker tautan.
const STORY = [
  ['story-1-guess', 'malam', judul('Guess the', 'word!', 280) + chip('Japanese', 640) + kartu('<span class="asia" style="font-size:300px">ねこ</span>', 740, 520) + momo(540, 1550, 250, 'berpikir')],
  ['story-2-answer', 'permen', judul('It means', 'cat!', 280) + kartu('<span class="asia" style="font-size:250px">ねこ</span><span style="font-size:100px;color:var(--ungu)">neko</span><svg id="kucing" width="260" height="260" viewBox="0 0 120 120" style="overflow:visible"></svg>', 620, 760) + momo(540, 1600, 190)],
  ['story-3-play', 'langit', judul('Want more', 'words?', 280) + layar(foto('cwPilih', 4), 610, 560, 610, 85) + chip('Play free at ' + ALAMAT, 1250)],
];

fs.mkdirSync(keluar, { recursive: true });
for (const [tinggi, daftarGambar, awalan] of [[1350, FEED, 'feed-'], [1920, STORY, '']]) {
  const chrome = await bukaChrome({ lebar: 1080, tinggi, skala: 1 });
  for (const [nama, latar, isi] of daftarGambar) {
    const html = path.join(folder, `ig-${nama}.html`);
    fs.writeFileSync(html, halaman(tinggi, latar, isi));
    await chrome.kirim('Page.navigate', { url: pathToFileURL(html).href });
    await tidur(900);
    await chrome.jalankan('Promise.all([...document.images].map((i) => i.decode()))');
    const { data } = await chrome.kirim('Page.captureScreenshot', { format: 'png' });
    fs.writeFileSync(path.join(keluar, `${awalan}${nama}.png`), Buffer.from(data, 'base64'));
  }
  await chrome.tutup();
}
console.log(fs.readdirSync(keluar).join(' '));
process.exit(0);
