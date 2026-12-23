// Video promosi "cerita" (panda menyapa, kamu belum bisa membalas, lalu belajar) dan video tutorial, keduanya tegak
// 1080x1920 berbahasa Indonesia. Tanpa narator: teks di layar, suara karakter (buat-ucapan.mjs), musik, dan efek.
//
// Pemakaian:  node --experimental-websocket tools/video/buat-cerita.mjs <promo|tutorial> [--cuplik]
// Folder sementara: VIDEO_TMP (berisi klip-cerita.json; direkam bila belum ada). Hasil: promosi/versi-6/.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { bukaChrome, tunggu } from './chrome.mjs';
import { rekamCerita } from './rekam-cerita.mjs';
import { bacaSuara } from './suara-anak.mjs';
import { fotoPada } from './susun.mjs';
import { tulisSuara } from './susun-anak.mjs';

const SINI = path.dirname(fileURLToPath(import.meta.url));
const FPS = 30;
const folder = path.resolve(process.env.VIDEO_TMP ?? path.join(os.tmpdir(), 'cilukata-video-cerita'));
const keluarDir = path.resolve(process.env.VIDEO_KELUAR ?? path.join(SINI, '../../promosi/versi-6'));
const [nama, ...opsi] = process.argv.slice(2);

fs.mkdirSync(folder, { recursive: true });
if (!fs.existsSync(path.join(folder, 'klip-cerita.json'))) await rekamCerita(folder);
const klip = JSON.parse(fs.readFileSync(path.join(folder, 'klip-cerita.json'), 'utf8'));
const T_ = klip.suara.tanda;
const panggung = klip.suara.panggung;
const foto = (k, t) => fotoPada(klip[k], t, folder);
/** Detik klip dari penanda, mis. 'gores', 'akhir-1', atau angka. */
const detik = (k, x) => {
  if (typeof x === 'number') return x;
  const [, tanda, geser] = x.match(/^([a-zA-Z]+\d?)([+-][\d.]+)?$/);
  const dasar = tanda === 'akhir' ? klip[k].durasi - 0.05 : klip[k].tanda[tanda];
  if (dasar === undefined) throw new Error(`Penanda tidak ada: ${k}.${x}`);
  return dasar + Number(geser ?? 0);
};
const PANDA = { biasa: foto('suara', T_.sambung + 1), senang: foto('suara', T_.terkirim1 + 1.2) };

// ---- pembangun adegan ----
const s = (k, dari, sampai, durasi) => ({ klip: k, dari: detik(k, dari), sampai: detik(k, sampai), durasi });
const hp = (judul, potongan, lain = {}) => ({ jenis: 'hp', latar: 'krem', judul, potongan, lama: potongan.reduce((n, p) => n + p.durasi, 0), musik: 'A', ...lain });
const cerita = (judul, lama, gelembung, lain = {}) => ({ jenis: 'cerita', latar: 'malam', judul, lama, gelembung, panda: PANDA.biasa, musik: 'pikir', ...lain });

const SAPA = { dari: 'teman', hz: '你好！', py: 'Nǐ hǎo!' };
const KENALAN = { dari: 'teman', hz: '我是熊熊。你好吗？', py: 'Wǒ shì Xióngxiong. Nǐ hǎo ma?' };
const MIK = 'Mode dengan mikrofon';
/** Dua giliran bicara; waktu menunggu pengenal suara dipotong. */
const bicara = () => {
  const anak = (n) => klip.suara.suara.find((x) => x.nama === `ucap-anak${n}`).t;
  return [
    s('suara', 'siap1+0.3', anak(1) + 1.6, anak(1) + 1.6 - (T_.siap1 + 0.3)),
    s('suara', 'terkirim1-0.3', 'terkirim1+2.4', 2.7),
    s('suara', 'siap2+0.3', anak(2) + 2.1, anak(2) + 2.1 - (T_.siap2 + 0.3)),
    s('suara', 'terkirim2-0.3', 'akhir', klip.suara.durasi - T_.terkirim2 + 0.3),
  ];
};

const PROMO = () => [
  cerita(['Bayangin, panda ini', 'nyapa kamu.'], 4.0, [{ ...SAPA, pada: 1.0 }], { ucapan: [[1.2, 'ucap-teman1']] }),
  cerita(['Kamu bisa', 'balas?'], 5.6, [{ ...KENALAN, pada: 0.3 }, { dari: 'kamu', polos: '…hah? 😳', pada: 3.6 }], { ucapan: [[0.4, 'ucap-teman2']], lanjutan: true }),
  hp(['Tenang.', 'Latihan dulu!'], [s('peta', 'mulai+0.4', 'akhir', 4.4)], { latar: 'bambu' }),
  hp(['Dengar, pilih,', 'langsung tahu.'], [s('soal', 'jawab+0.9', 'jawab+5.6', 4.6)]),
  hp(['Selesai?', 'Dapat stiker!'], [s('soal', 'hasil+0.1', 'akhir', 3.0)], { latar: 'ungu' }),
  hp(['Nulis Hanzi?', 'Pakai jari aja.'], [s('nulis', 'lihat+0.3', 'lihat+2.1', 1.8), s('nulis', 'gores', 'akhir', 4.6)]),
  hp(['Sekarang,', 'video call dia!'], [s('telepon', 'mulai+0.6', 'dipilih', 3.0)], { latar: 'bambu', musik: 'C' }),
  hp(['Jawab pakai', 'suaramu.'], bicara(), { latar: 'bambu', chip: MIK, musik: 'C' }),
  cerita(['Tadi bengong,', 'sekarang nyapa!'], 4.0, [{ ...SAPA, dari: 'kamu', pada: 0.4 }], { latar: 'bambu', panda: PANDA.senang, ucapan: [[0.6, 'ucap-anak1']], efek: [[1.6, 'bintang']], musik: 'B' }),
  { jenis: 'akhir', latar: 'ungu', lama: 5.0, panda: PANDA.senang, isiAkhir: ['Belajar Mandarin', 'untuk semua umur', 'Gratis, tanpa iklan'], musik: 'B', efek: [[0.1, 'bintang']] },
];

const TUTORIAL = () => [
  { jenis: 'judulSaja', latar: 'krem', lama: 3.5, judul: ['Cara pakai', 'Cilukata'], panda: PANDA.senang, musik: 'A', efek: [[0.1, 'bintang']] },
  hp(['1. Masuk', 'dulu'], [s('masuk', 0, 'akhir', 6)], { sub: 'Pakai akun Google atau email', musik: 'C' }),
  hp(['2. Pilih', 'caramu'], [s('mode', 'mulai', 'akhir', 6)], { sub: 'Tanpa mikrofon atau dengan mikrofon', musik: 'C' }),
  hp(['3. Ikuti', 'jalannya'], [s('peta', 'mulai', 'akhir', 6)], { sub: 'Panda menunggu di pelajaranmu', latar: 'bambu' }),
  hp(['4. Mulai', 'pelajaran'], [s('soal', 'mulai', 'soal', 5)], { sub: 'Ketuk batunya, lalu tekan Mulai' }),
  hp(['5. Jawab', 'soalnya'], [s('soal', 'jawab', 'terjawab-0.1', 8)], { sub: 'Pilih jawaban, lalu tekan Periksa', musik: 'C' }),
  hp(['6. Dapat', 'stiker'], [s('soal', 'hasil', 'akhir', 5)], { sub: 'Tiap pelajaran baru yang selesai dapat satu', latar: 'ungu' }),
  hp(['7. Menulis', 'Hanzi'], [s('nulis', 'daftar', 'lihat-0.05', 4)], { sub: 'Huruf tampil lima-lima', musik: 'C' }),
  hp(['Lihat dulu,', 'lalu jiplak'], [s('nulis', 'lihat', 'jiplak+1.8', 6), s('nulis', 'gores', 'akhir', 8)], { sub: 'Ikuti urutan goresannya', musik: 'C' }),
  hp(['8. Video Call', 'sama panda'], [s('telepon', 'mulai', 'dipilih', 5)], { sub: 'Pilih teman ngobrol', latar: 'bambu' }),
  hp(['Bingung?', 'Tekan Bantuan'], [s('telepon', 'sambung', 'akhir', 11)], { sub: 'Tanpa mikrofon: pakai contoh atau ketik', latar: 'bambu', musik: 'C' }),
  hp(['9. Jawab', 'pakai suara'], bicara(), { latar: 'bambu', chip: 'Mode mikrofon: tekan mik, ngomong', musik: 'C' }),
  hp(['10. Cari', 'di Kamus'], [s('kamus', 'mulai', 'akhir', 11)], { sub: 'Ketik Indonesia, Hanzi, atau pinyin', musik: 'C' }),
  hp(['11. Buka', 'Profil'], [s('profil', 'mulai', 'akhir', 13)], { sub: 'Album stiker, bahasa tampilan, dan mode' }),
  hp(['Simpan ke', 'layar utama'], [s('profil', 'mulai+0.5', 'mulai+0.6', 5)], { sub: 'Di Profil, biar dibuka seperti aplikasi', musik: 'C', penunjuk: { x: 17, y: 415, w: 356, h: 50 } }),
  { jenis: 'akhir', latar: 'ungu', lama: 5.5, panda: PANDA.senang, isiAkhir: ['Gampang, kan?', 'Yuk mulai!', 'Selamat belajar'], musik: 'B', efek: [[0.1, 'bintang']] },
];

const naskah = (nama === 'tutorial' ? TUTORIAL : PROMO)();

// ---- garis waktu ----
let jalan = 0;
const adegan = naskah.map((a) => {
  const hasil = { ...a, mulai: jalan };
  let u = 0;
  hasil.potongan = (a.potongan ?? []).map((p) => {
    // Rekaman boleh dipercepat, tidak pernah diperlambat (sisanya ditahan).
    const q = { ...p, mulai: u, laju: Math.max(1, (p.sampai - p.dari) / p.durasi) };
    u += p.durasi;
    return q;
  });
  jalan += a.lama;
  return hasil;
});
const durasi = jalan;

const bunyi = [], narasi = [];
const tambah = (t, n) => { if (!bunyi.some((b) => b.nama === n && Math.abs(b.t - t) < 0.12)) bunyi.push({ t, nama: n }); };
const ucap = (t, id) => narasi.push({ id, t, data: bacaSuara(path.join(SINI, 'suara-ucap', `${id}.wav`)) });
adegan.forEach((a, i) => {
  if (i && !a.lanjutan) tambah(a.mulai, 'wus');
  for (const g of a.gelembung ?? []) tambah(a.mulai + g.pada, 'pop');
  for (const [t, n] of a.efek ?? []) tambah(a.mulai + t, n);
  for (const [t, id] of a.ucapan ?? []) ucap(a.mulai + t, id);
  for (const p of a.potongan) {
    for (const x of klip[p.klip].suara) {
      if (x.t < p.dari || x.t >= p.sampai) continue;
      const t = a.mulai + p.mulai + (x.t - p.dari) / p.laju;
      if (x.nama.startsWith('ucap-')) ucap(t, x.nama); else tambah(t, x.nama);
    }
  }
});

/** Keadaan panggung pada detik `T`. */
function keadaan(T) {
  let i = 0;
  while (i + 1 < adegan.length && T >= adegan[i + 1].mulai - 1e-6) i += 1;
  const a = adegan[i];
  const t = T - a.mulai;
  const dasar = { jenis: a.jenis, latar: a.latar, judul: a.judul, sub: a.sub, chip: a.chip, lanjutan: a.lanjutan, t, T, panda: a.panda, panggung, isiAkhir: a.isiAkhir };
  if (a.jenis === 'cerita') return { ...dasar, gelembung: a.gelembung.map((g) => ({ ...g, umur: t - g.pada })) };
  if (a.jenis !== 'hp') return dasar;
  let n = 0;
  while (n + 1 < a.potongan.length && t >= a.potongan[n + 1].mulai) n += 1;
  const p = a.potongan[n];
  const k = klip[p.klip];
  const waktu = p.dari + Math.min((t - p.mulai) * p.laju, Math.max(0, p.sampai - p.dari - 0.001));
  const ketuk = k.ketuk.find((x) => !x.tanpaKlik && x.x !== undefined && waktu >= x.t && waktu < x.t + 0.45 && x.t >= p.dari - 0.1);
  // Lingkaran penunjuk tombol hanya untuk tutorial.
  const sorot = nama === 'tutorial' && k.ketuk.find((x) => x.kotak && waktu >= x.mulai && waktu < x.t);
  return {
    ...dasar,
    src: fotoPada(k, waktu, folder),
    sentuh: ketuk ? { x: ketuk.x, y: ketuk.y, k: (waktu - ketuk.t) / 0.45 } : null,
    lingkar: a.penunjuk ? { ...a.penunjuk, umur: t - 0.8 } : sorot ? { ...sorot.kotak, umur: waktu - sorot.mulai } : null,
  };
}

// ---- potret dan rakit ----
const bukaPanggung = async () => {
  const chrome = await bukaChrome({ lebar: 1080, tinggi: 1920, skala: 1 });
  await chrome.kirim('Page.navigate', { url: pathToFileURL(path.join(SINI, 'panggung-cerita.html')).href });
  await tunggu('panggung siap', () => chrome.jalankan('typeof gambar === "function"'));
  return chrome;
};
const potretKe = async (chrome, T, berkas, format) => {
  await chrome.jalankan(`gambar(${JSON.stringify(keadaan(T))})`);
  const { data } = await chrome.kirim('Page.captureScreenshot', format === 'png' ? { format } : { format: 'jpeg', quality: 92 });
  fs.writeFileSync(berkas, Buffer.from(data, 'base64'));
};

const temuan = new Set();
if (nama === 'promo' && durasi >= 60) temuan.add(`lama ${durasi.toFixed(1)} detik, seharusnya di bawah 60`);
console.log(`${nama}: ${durasi.toFixed(1)} detik; ${adegan.map((a) => a.lama.toFixed(1)).join(' ')}`);

if (opsi.includes('--cuplik')) {
  const tujuan = path.join(folder, `cuplik-${nama}`);
  fs.rmSync(tujuan, { recursive: true, force: true });
  fs.mkdirSync(tujuan, { recursive: true });
  const chrome = await bukaPanggung();
  for (const [i, a] of adegan.entries()) {
    await potretKe(chrome, a.mulai + a.lama * 0.78, path.join(tujuan, `${String(i).padStart(2, '0')}.png`), 'png');
    for (const x of await chrome.jalankan('periksa()')) temuan.add(`adegan ${i}: ${x}`);
  }
  await chrome.tutup();
} else {
  const total = Math.round(durasi * FPS);
  const dir = path.join(folder, `bingkai-${nama}`);
  fs.rmSync(dir, { recursive: true, force: true });
  fs.mkdirSync(dir, { recursive: true });
  const bingkai = Array.from({ length: total }, (_, n) => ({ file: path.join(dir, `${String(n).padStart(5, '0')}.jpg`), n: 1 }));
  let berikut = 0;
  await Promise.all(Array.from({ length: 4 }, async () => {
    const chrome = await bukaPanggung();
    try {
      while (berikut < total) {
        const n = berikut++;
        await potretKe(chrome, n / FPS, bingkai[n].file);
        if (n % 900 === 0) console.log(`  bingkai ${n}/${total}`);
      }
    } finally {
      await chrome.tutup();
    }
  }));
  const wav = path.join(folder, `${nama}.wav`);
  tulisSuara({ bagian: adegan.map((a) => ({ t: a.mulai, nama: a.musik })), narasi, bunyi }, total / FPS, wav);
  const keluar = path.join(keluarDir, `cilukata-${nama}-v6.mp4`);
  const daftar = path.join(folder, `${nama}.json`);
  fs.mkdirSync(keluarDir, { recursive: true });
  fs.writeFileSync(daftar, JSON.stringify({ fps: FPS, lebar: 1080, tinggi: 1920, bingkai, suara: wav, keluar, kanal: 2, bitrate: 4_000_000 }));
  execFileSync('/usr/bin/swift', ['-suppress-warnings', path.join(SINI, 'rakit.swift'), daftar], { stdio: 'inherit' });
  console.log(keluar);
}
console.log(temuan.size ? `PERIKSA:\n  ${[...temuan].join('\n  ')}` : 'zona aman: tidak ada temuan');
process.exit(temuan.size ? 2 : 0);
