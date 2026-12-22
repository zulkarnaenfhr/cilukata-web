// Rekaman untuk video promosi: layar ASLI situs pada tiga ukuran (HP, tablet, laptop), tiap ukuran satu sesi
// Chrome dengan profil sementara yang baru (tanpa data pribadi). Hasil: <folder>/klip-iklan.json.
// Klip pelajaran, kamus, dan menulis memakai aksi yang sama dengan video tutorial (rekam.mjs).
//
// Pemakaian:  node --experimental-websocket tools/video/rekam-iklan.mjs <folder-sementara> [hp|tablet|laptop ...]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { bukaChrome, tidur, tunggu } from './chrome.mjs';
import { SITUS, KLIP, bacaSoal, buatPerekam, bukaPelajaran, keluarPelajaran, satuSoal, sudah, tombol, tombolAwal } from './rekam.mjs';

/** Ukuran layar tiap perangkat (piksel CSS) dan kerapatan fotonya. */
export const PERANGKAT = {
  hp: { lebar: 390, tinggi: 844, skala: 2, hp: true },
  tablet: { lebar: 1024, tinggi: 768, skala: 1.5, hp: true },
  laptop: { lebar: 1280, tinggi: 800, skala: 1.5, hp: false },
};

const SOAL = `!!document.querySelector('.opsi-daftar, .susun__bank, .pasang')`;
const BANTUAN = `!!${tombolAwal('Bantuan')}`;

/** Pindah bahasa lewat tombol di atas peta (0 Mandarin, 1 Inggris, 2 Jepang). */
async function pilihBahasa(p, urutan) {
  await p.pergi('#/peta');
  await p.tunggu('tombol bahasa', `!!document.querySelector('.bahasa button')`);
  await p.jalankan(`document.querySelectorAll('.bahasa button')[${urutan}].click()`);
  await tidur(1500);
  await p.tunggu('peta', `!!document.querySelector('[data-pelajaran]')`);
}

/** Satu soal yang dijawab benar di pelajaran pertama sebuah bahasa. Kartu materi dilewati di luar rekaman. */
const soalBahasa = (urutan, berkas) => async (p) => {
  await p.lompati(async () => {
    sudah.clear();
    await pilihBahasa(p, urutan);
    await bukaPelajaran(p);
    for (let i = 0; i < 8; i += 1) {
      if (await p.jalankan(SOAL)) break;
      await p.ketuk(tombol('Lanjut'), { cepat: true });
      await tidur(300);
    }
  });
  p.tanda('soal');
  await satuSoal(p, bacaSoal(berkas)[0], { diamSoal: 1.4, diamUmpan: 4 });
  await p.lompati(() => keluarPelajaran(p));
};

/** Peta belajar dengan kartu pelajaran terbuka. */
async function peta(p) {
  await p.pergi('#/peta');
  await p.tunggu('peta', `!!document.querySelector('[data-pelajaran]')`);
  await p.diam(1.5);
  p.tanda('buka');
  await p.ketuk(`document.querySelector('[data-pelajaran]')`);
  await p.diam(6);
}

/** Video Call bahasa Jepang dengan Momo, si panda: jawabannya diketik. */
async function panggilanMomo(p) {
  await p.lompati(async () => {
    await pilihBahasa(p, 2);
    await p.pergi('#/panggilan');
    await p.tunggu('hub', `!!document.querySelector('.kartu-tokoh')`);
  });
  await p.diam(0.4);
  p.tanda('hub');
  await p.ketuk(`[...document.querySelectorAll('.kartu-tokoh')].find((e) => e.textContent.includes('Momo')).closest('button')`);
  await p.diam(1.2);
  await p.ketuk(`(document.querySelector('.baris-topik button') ?? document.querySelector('.baris-topik').closest('button') ?? document.querySelector('.baris-topik'))`);
  await p.tunggu('dering', `!!document.querySelector('.telepon__dering')`);
  p.tanda('dering');
  await p.tunggu('giliranmu', BANTUAN, 40000);
  p.tanda('giliran');
  await p.diam(1.4);
  for (const [i, jawaban] of ['はじめまして。わたしはアンディです。', 'わたしはインドネシアじんです。'].entries()) {
    p.tanda(`ketik${i}`);
    await p.ketik('input.telepon__kolom', jawaban);
    await p.diam(0.6);
    await p.ketuk(tombol('Kirim'));
    p.suara('correct', 0.1);
    p.tanda(`kirim${i}`);
    await p.diam(0.8);
    await p.tunggu('giliran berikut', BANTUAN, 40000);
    await p.diam(2);
  }
  await p.lompati(async () => { await p.pergi('#/panggilan'); });
}

/** Klip tiap perangkat. Urutannya penting karena keadaan aplikasi terbawa. */
const DAFTAR = {
  hp: {
    hpMode: KLIP.mode,
    hpMandarin: soalBahasa(0, 'course.json'),
    hpInggris: soalBahasa(1, 'course_en.json'),
    hpJepang: soalBahasa(2, 'course_ja.json'),
    // Sesudah soal tiga bahasa: kembali ke Mandarin (pelajaran pertama belum selesai), lalu satu pelajaran penuh.
    async hpPelajaran(p) {
      await p.lompati(async () => { await pilihBahasa(p, 0); await p.gulir(-20000, 0.2); });
      sudah.clear();
      await KLIP.pelajaran(p);
    },
    async hpPeta(p) {
      await p.lompati(async () => { await pilihBahasa(p, 0); await p.gulir(-20000, 0.2); });
      await p.diam(2.5);
      await p.gulir(360, 2.2);
      await p.diam(1.5);
      await p.gulir(-360, 1.5);
      await p.diam(1);
    },
  },
  tablet: { tbPeta: peta, tbKamus: KLIP.kamus, tbMenulis: KLIP.menulis },
  laptop: { lpPeta: peta, lpPanggilan: panggilanMomo },
};

/** Merekam semua perangkat (atau yang disebut saja; klip perangkat lain dipertahankan). */
export async function rekamIklan(folder, hanya = []) {
  fs.mkdirSync(folder, { recursive: true });
  const berkas = path.join(folder, 'klip-iklan.json');
  const hasil = hanya.length && fs.existsSync(berkas) ? JSON.parse(fs.readFileSync(berkas, 'utf8')) : {};
  for (const [perangkat, klip] of Object.entries(DAFTAR)) {
    if (hanya.length && !hanya.includes(perangkat)) continue;
    console.log(`perangkat ${perangkat}`);
    const chrome = await bukaChrome(PERANGKAT[perangkat]);
    try {
      await chrome.kirim('Page.navigate', { url: SITUS });
      await tunggu('pilih mode', () => chrome.jalankan(`document.querySelector('h1')?.textContent === 'Siapa yang main?'`), 40000);
      await chrome.jalankan(`navigator.serviceWorker.ready.then(() => true)`);
      await chrome.jalankan(`document.head.insertAdjacentHTML('beforeend', '<style>*:focus, *:focus-visible { outline: none !important; }</style>')`);
      // Di HP, pemilihan mode ikut direkam (klip hpMode); di perangkat lain dipilih di luar rekaman.
      if (perangkat !== 'hp') { await chrome.jalankan(`${tombolAwal('Anak')}.click()`); await tidur(1500); }
      const p = buatPerekam(chrome, folder);
      for (const [nama, aksi] of Object.entries(klip)) {
        sudah.clear();
        try {
          hasil[nama] = await p.rekam(nama, () => aksi(p));
        } catch (galat) {
          const { data } = await chrome.kirim('Page.captureScreenshot', { format: 'png' });
          fs.writeFileSync(path.join(folder, `galat-${nama}.png`), Buffer.from(data, 'base64'));
          throw galat;
        }
        fs.writeFileSync(berkas, JSON.stringify(hasil));
      }
    } finally {
      await chrome.tutup();
    }
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [folder, ...hanya] = process.argv.slice(2);
  if (!folder) { console.error('Pemakaian: rekam-iklan.mjs <folder-sementara> [hp|tablet|laptop ...]'); process.exit(1); }
  rekamIklan(path.resolve(folder), hanya).then(() => process.exit(0), (g) => { console.error(g.message); process.exit(1); });
}
