// Pembuat seri konten: per konten satu video tegak (1080x1920), satu gambar feed (1080x1350), dan caption; plus
// jadwal posting. Tidak mengunduh apa pun.
//
// Pemakaian:  node --experimental-websocket tools/video/buat-seri.mjs [id ...] [--rekam] [--cuplik] [--gambar]
//   --cuplik: hanya foto tengah tiap adegan (untuk memeriksa tata letak); --gambar: hanya gambar, caption, jadwal.
// Folder sementara: VIDEO_TMP, atau <tmp>/cilukata-video-seri. Hasil: promosi/seri-konten/.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { bukaChrome, tidur } from './chrome.mjs';
import { chip, halaman, judul, layar, momo } from './ig-halaman.mjs';
import { SERI } from './naskah-seri.mjs';
import { rekamSeri } from './rekam-seri.mjs';
import { muatSuara } from './suara-anak.mjs';
import { subtitle } from './subtitle.mjs';
import { cuplik, garisWaktu, susunAnak } from './susun-anak.mjs';
import { fotoPada, waktuKlip } from './susun.mjs';

const SINI = path.dirname(fileURLToPath(import.meta.url));
const folder = path.resolve(process.env.VIDEO_TMP ?? path.join(os.tmpdir(), 'cilukata-video-seri'));
const folderSuara = path.join(SINI, 'suara-seri');
const keluar = path.resolve(process.env.VIDEO_KELUAR ?? path.join(SINI, '../../promosi/seri-konten'));
const arg = process.argv.slice(2);
const minta = arg.filter((a) => !a.startsWith('--'));
const pilih = SERI.map((v, i) => ({ ...v, hari: i + 1 })).filter((v) => !minta.length || minta.includes(v.id));
const nama = (v) => `hari-${String(v.hari).padStart(2, '0')}-${v.id}`;

fs.mkdirSync(folder, { recursive: true });
fs.mkdirSync(keluar, { recursive: true });
if (arg.includes('--rekam') || !fs.existsSync(path.join(folder, 'klip-seri.json'))) await rekamSeri(folder);
const klip = JSON.parse(fs.readFileSync(path.join(folder, 'klip-seri.json'), 'utf8'));

// Narasi: hanya baris yang belum ada atau teksnya berubah yang dibuat ulang. Nama teman dibacakan menurut ejaannya.
const UCAPAN = [[/Xiongxiong/g, 'Shyong shyong'], [/\bteman\b/g, 'tuh-mahn'], [/huruf/g, 'hoo-roof'], [/neko/g, 'neh-ko']];
const narasi = SERI.flatMap((v) => v.adegan.map((a, i) => {
  const ucapan = UCAPAN.reduce((t, [dari, ke]) => t.replace(dari, ke), a.narasi);
  return { id: a.id, suara: i === 0 ? 'laki' : 'perempuan', teks: a.narasi, ...(ucapan !== a.narasi && { ucapan }) };
}));
const berkasNarasi = path.join(SINI, 'narasi-seri.json');
const lama = fs.existsSync(berkasNarasi) ? Object.fromEntries(JSON.parse(fs.readFileSync(berkasNarasi, 'utf8')).map((n) => [n.id, JSON.stringify(n)])) : {};
const baru = narasi.filter((n) => lama[n.id] !== JSON.stringify(n) || !fs.existsSync(path.join(folderSuara, `${n.id}.wav`))).map((n) => n.id);
fs.writeFileSync(berkasNarasi, `[\n${narasi.map((n) => `  ${JSON.stringify(n)}`).join(',\n')}\n]\n`);
if (baru.length && !arg.includes('--gambar')) {
  execFileSync(process.execPath, [path.join(SINI, 'buat-suara.mjs'), ...baru], { stdio: 'inherit', env: { ...process.env, NARASI: 'narasi-seri.json', SUARA_DIR: folderSuara } });
}

const baca = (n) => fs.readFileSync(path.join(SINI, n), 'utf8');
const panggung = ['panggung-callwrite.js', 'panggung-v4.js', 'panggung-seri.js'].map(baca).join('\n');
/** Titik tengah kamera yang ditulis dengan nama `fokus` klip diganti angkanya. */
const arahkan = (a) => ({
  ...a,
  layar: a.layar?.map((p) => {
    const fy = typeof p.kamera.fy === 'string' ? klip[p.klip].fokus[p.kamera.fy] : p.kamera.fy;
    if (!Number.isFinite(fy)) throw new Error(`Fokus "${p.kamera.fy}" tidak ada di klip ${p.klip}`);
    return { ...p, kamera: { ...p.kamera, fy } };
  }),
});

const masalah = [];
if (!arg.includes('--gambar')) {
  for (const v of pilih) {
    const suara = muatSuara(folderSuara, v.adegan.map((a) => a.id));
    if (suara.size !== v.adegan.length) throw new Error(`Suara narasi kurang untuk ${v.id}`);
    const isi = v.adegan.map((a) => ({ ...arahkan(a), opsi: { ...a.opsi, sub: subtitle(a.narasi, suara.get(a.id)) } }));
    const garis = garisWaktu(isi, klip, suara);
    if (arg.includes('--cuplik')) {
      const detik = garis.adegan.map((a) => Number((a.mulai + a.lama * 0.72).toFixed(1)));
      masalah.push(...(await cuplik(garis, detik, klip, folder, path.join(folder, 'cuplik', v.id), panggung)).map((s) => `${v.id} ${s}`));
    } else {
      masalah.push(...(await susunAnak(`seri-${v.id}`, garis, klip, folder, path.join(keluar, nama(v), 'video.mp4'), panggung)).map((s) => `${v.id} ${s}`));
      fs.rmSync(path.join(folder, `bingkai-anak-seri-${v.id}`), { recursive: true, force: true });
    }
  }
}

if (!arg.includes('--cuplik')) {
  const chrome = await bukaChrome({ lebar: 1080, tinggi: 1350, skala: 1 });
  for (const v of pilih) {
    const g = v.gambar, k = klip[g.klip];
    const [, tanda, geser] = g.tanda.match(/^([a-z]+)([+-][\d.]+)?$/);
    const src = fotoPada(k, waktuKlip(k, tanda) + Number(geser ?? 0), folder);
    const potong = k.ukuran.tinggi === 600 ? 0 : /^(tulis)/.test(g.klip) ? 150 : 0;
    const isi = judul(g.atas, g.bawah, 60) + layar(src, 385, 640, 790, potong, v.hari % 2 ? -1.5 : 1.5) + chip(g.chip, 1190) + momo(130, 1335, 120);
    const html = path.join(folder, `gambar-${v.id}.html`);
    fs.writeFileSync(html, halaman(1350, g.latar, isi));
    await chrome.kirim('Page.navigate', { url: pathToFileURL(html).href });
    await tidur(700);
    await chrome.jalankan('Promise.all([...document.images].map((i) => i.decode()))');
    const { data } = await chrome.kirim('Page.captureScreenshot', { format: 'png' });
    fs.mkdirSync(path.join(keluar, nama(v)), { recursive: true });
    fs.writeFileSync(path.join(keluar, nama(v), 'gambar.png'), Buffer.from(data, 'base64'));
    fs.writeFileSync(path.join(keluar, nama(v), 'caption.txt'), `${v.caption}\n`);
  }
  await chrome.tutup();
  const semua = SERI.map((v, i) => ({ ...v, hari: i + 1 }));
  fs.writeFileSync(path.join(keluar, 'JADWAL.md'), [
    '# Jadwal posting Cilukata (16 hari, satu konten per hari)', '',
    'Tiap folder berisi: video.mp4 (Reels, TikTok, Story), gambar.png (feed), caption.txt (tinggal salin).', '',
    '| Hari | Konten | Folder |', '|---|---|---|', ...semua.map((v) => `| ${v.hari} | ${v.judul} | ${nama(v)} |`), '',
    '## Cara pakai', '',
    '1. Buka folder hari itu, unggah video.mp4 ke Reels dan TikTok, tempel isi caption.txt.',
    '2. Unggah video yang sama ke Instagram Story, tambah stiker "Link" ke https://cilukata-web.vercel.app',
    '3. Unggah gambar.png ke feed (boleh di jam lain).', '',
    'Sebelum posting pertama: coba sendiri masuk pakai Google di HP.', '',
  ].join('\n'));
}
console.log(masalah.length ? `PERIKSA:\n  ${masalah.join('\n  ')}` : 'zona aman: tidak ada temuan');
process.exit(masalah.length ? 2 : 0);
