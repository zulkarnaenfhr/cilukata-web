// Tiga klip tambahan untuk video gaya TikTok (layar ASLI situs, ukuran HP, profil Chrome sementara dan baru):
//   tombolMain : pindah bahasa di peta lalu tombol "Main" (dengan sorotan)
//   tulisSalah : menulis 大 dengan goresan yang salah urutan (ditolak aplikasi), lalu yang benar
//   hpPanda    : Video Call dengan Momo, si panda; jawaban diketik
// Klip lainnya memakai rekaman video lama (rekam-tutorial.mjs dan rekam-iklan.mjs). Hasil: <folder>/klip-tiktok.json.
//
// Pemakaian:  node --experimental-websocket tools/video/rekam-tiktok.mjs <folder-sementara>
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { bukaChrome, tidur, tunggu } from './chrome.mjs';
import { SITUS, buatPerekam, goresanAksara, tombol, tombolAwal } from './rekam.mjs';

const UKURAN = { lebar: 390, tinggi: 844, skala: 3, hp: true };
const BANTUAN = `!!${tombolAwal('Bantuan')}`;
const BAHASA = (urutan) => `document.querySelectorAll('.bahasa button')[${urutan}]`;
const PETA = `!!document.querySelector('[data-pelajaran]')`;

/** Tiap klip berjalan di sesi Chrome sendiri: [lama sorotan sebelum ketuk, aksi]. */
const DAFTAR = {
  tombolMain: [1.1, async (p) => {
    p.tanda('peta');
    await p.diam(1.2);
    await p.ketuk(BAHASA(1));
    await p.diam(1.6);
    await p.ketuk(BAHASA(0));
    await p.diam(1.6);
    p.tanda('main');
    await p.diam(0.3);
    await p.ketuk(`document.querySelector('.main-bar__main')`);
    await p.tunggu('pelajaran', `!!document.querySelector('.soal') || !!${tombol('Mulai')}`);
    p.tanda('buka');
    await p.diam(3);
  }],

  tulisSalah: [0, async (p) => {
    await p.lompati(async () => {
      await p.pergi('#/menulis/huruf/%E5%A4%A7');
      await p.tunggu('animasi', `!!document.querySelector('.animasi')`, 30000);
      await p.jalankan(`${tombol('Jiplak')}.click()`);
      await p.tunggu('papan', `!!document.querySelector('.papan__kisi')`);
      await p.jalankan(`scrollTo(0, 0)`);
    });
    const garis = await goresanAksara(p, '大');
    await p.diam(0.6);
    p.tanda('mulai');
    await p.gores(garis[2]); // goresan ketiga didahulukan: ditolak (tinta memerah sebentar)
    p.tanda('merah');
    await p.diam(1.2);
    p.tanda('benar');
    for (const g of garis) { await p.gores(g); await tidur(150); }
    p.tanda('selesai');
    p.suara('correct');
    await p.diam(2);
  }],

  hpPanda: [0, async (p) => {
    await p.lompati(async () => {
      await p.jalankan(`${BAHASA(2)}.click()`);
      await tidur(1500);
      await p.tunggu('peta', PETA);
      await p.pergi('#/panggilan');
      await p.tunggu('hub', `!!document.querySelector('.kartu-tokoh')`);
    });
    await p.diam(0.5);
    p.tanda('hub');
    await p.ketuk(`[...document.querySelectorAll('.kartu-tokoh')].find((e) => e.textContent.includes('Momo')).closest('button')`);
    await p.diam(1.2);
    await p.ketuk(`(document.querySelector('.baris-topik button') ?? document.querySelector('.baris-topik').closest('button') ?? document.querySelector('.baris-topik'))`);
    await p.tunggu('giliranmu', BANTUAN, 40000);
    p.tanda('giliran');
    await p.diam(1.5);
    p.tanda('ketik');
    await p.ketik('input.telepon__kolom', 'はじめまして。わたしはアンディです。');
    await p.diam(0.8);
    await p.ketuk(tombol('Kirim'));
    p.suara('correct', 0.1);
    p.tanda('kirim');
    await p.diam(0.8);
    await p.tunggu('giliran berikut', BANTUAN, 40000);
    await p.diam(2);
  }],
};

/** Merekam klip tambahan (atau yang disebut saja). */
export async function rekamTiktok(folder, hanya = []) {
  fs.mkdirSync(folder, { recursive: true });
  const berkas = path.join(folder, 'klip-tiktok.json');
  const hasil = hanya.length && fs.existsSync(berkas) ? JSON.parse(fs.readFileSync(berkas, 'utf8')) : {};
  for (const [nama, [jedaKetuk, aksi]] of Object.entries(DAFTAR)) {
    if (hanya.length && !hanya.includes(nama)) continue;
    const chrome = await bukaChrome(UKURAN);
    try {
      await chrome.kirim('Page.navigate', { url: SITUS });
      await tunggu('pilih mode', () => chrome.jalankan(`document.querySelector('h1')?.textContent === 'Siapa yang main?'`), 40000);
      await chrome.jalankan(`navigator.serviceWorker.ready.then(() => true)`);
      await chrome.jalankan(`document.head.insertAdjacentHTML('beforeend', '<style>*:focus, *:focus-visible { outline: none !important; }</style>')`);
      await chrome.jalankan(`${tombolAwal('Anak')}.click()`);
      await tunggu('peta', () => chrome.jalankan(PETA), 40000);
      await tidur(1000);
      const p = buatPerekam(chrome, folder, { jedaKetuk });
      try {
        hasil[nama] = await p.rekam(nama, () => aksi(p));
      } catch (galat) {
        const { data } = await chrome.kirim('Page.captureScreenshot', { format: 'png' });
        fs.writeFileSync(path.join(folder, `galat-${nama}.png`), Buffer.from(data, 'base64'));
        throw galat;
      }
      fs.writeFileSync(berkas, JSON.stringify(hasil));
    } finally {
      await chrome.tutup();
    }
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [folder, ...hanya] = process.argv.slice(2);
  if (!folder) { console.error('Pemakaian: rekam-tiktok.mjs <folder-sementara>'); process.exit(1); }
  rekamTiktok(path.resolve(folder), hanya).then(() => process.exit(0), (g) => { console.error(g.message); process.exit(1); });
}
