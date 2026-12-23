// Rekaman untuk video anak (versi 3): layar ASLI situs dengan bahasa tampilan Inggris, ukuran HP (plus tablet dan
// laptop untuk adegan perangkat). Arti kata dan catatan pelajaran di aplikasi masih berbahasa Indonesia, jadi soal yang
// direkam dipilih yang isinya hiragana, romaji, pinyin, atau kata Inggris. Profil Chrome sementara dan baru (tanpa data
// pribadi). Hasil: <folder>/klip-anak.json.
//
// Pemakaian:  node --experimental-websocket tools/video/rekam-anak.mjs <folder-sementara> [sesi ...]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { bukaChrome, tidur, tunggu } from './chrome.mjs';
import { sesiUji } from './sesi-uji.mjs';
import { SITUS, bacaSoal, buatPerekam, goresanAksara, tab, tombol, tombolAwal } from './rekam.mjs';

const PROYEK = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const HP = { lebar: 390, tinggi: 844, skala: 3, hp: true };
const TABLET = { lebar: 1024, tinggi: 768, skala: 1.5, hp: true };
const LAPTOP = { lebar: 1280, tinggi: 800, skala: 1.5, hp: false };
const UA_IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1';
/** Bahasa tampilan Inggris dipasang sebelum halaman memuat apa pun. */
export const TAMPILAN = `try { localStorage.setItem('cilukata.tampilan.v1', '{"v":1,"data":{"bahasa":"en"}}'); } catch {}`;
/** Lama tombol disorot sebelum diketuk (detik). */
const JEDA_KETUK = 1.1;

const PETA = `!!document.querySelector('[data-pelajaran]')`;
const BAHASA = (urutan) => `document.querySelectorAll('.bahasa button')[${urutan}]`;
const TAMPIL = (nama) => `[...document.querySelectorAll('.pilih-tampilan button')].find((b) => b.textContent.trim() === ${JSON.stringify(nama)})`;
export const MOMO = `[...document.querySelectorAll('.kartu-tokoh')].find((e) => e.textContent.includes('Momo')).closest('button')`;
export const TOPIK = `(document.querySelector('.baris-topik button') ?? document.querySelector('.baris-topik').closest('button') ?? document.querySelector('.baris-topik'))`;
const KOLOM = 'input.telepon__kolom';
const BANTUAN = `!!${tombolAwal('Help')}`;
const OPSI = (teks) => `[...document.querySelectorAll('.opsi-daftar button')].find((b) => b.querySelector('.opsi__teks').textContent.trim() === ${JSON.stringify(teks)})`;
const SOAL = {
  zh: bacaSoal('course.json')[0],
  en: bacaSoal('course_en.json')[0],
  ja: bacaSoal('course_ja.json')[0],
};
const URUTAN = { zh: 0, en: 1, ja: 2 };

/** Klik tanpa direkam (dipakai di dalam `lompati`). */
async function klik(p, ekspresi, jeda = 0.45) {
  await p.tunggu(`elemen ${ekspresi}`, `!!(${ekspresi})`);
  await p.jalankan(`(${ekspresi}).click()`);
  await tidur(jeda * 1000);
}

/** Ke peta lalu pindah bahasa yang dipelajari, tanpa direkam. */
export async function pilihBahasa(p, kode) {
  await p.pergi('#/peta');
  await klik(p, BAHASA(URUTAN[kode]), 1.2);
  await p.tunggu('peta', PETA);
  await p.jalankan('scrollTo(0, 0)');
}

/** Soal yang sedang tampil beserta cara menjawabnya menurut materi. */
async function baca(p, pelajaran, sudah) {
  const layar = await p.jalankan(`(() => ({
    pasang: !!document.querySelector('.pasang'),
    ketik: !!document.querySelector('.soal input'),
    opsi: [...document.querySelectorAll('.opsi-daftar .opsi__teks')].map((b) => b.textContent.trim()),
    isi: document.querySelector('.soal')?.textContent ?? '',
    soal: !!document.querySelector('.soal'),
  }))()`);
  const bersih = (t) => t.replaceAll('*', '');
  if (!layar.soal) return { jenis: 'habis' };
  const cari = (syarat) => {
    // Soal yang tadi salah ditanyakan lagi di akhir pelajaran, jadi soal yang sudah dipakai boleh dipakai ulang.
    const cocok = pelajaran.exercises.filter(syarat);
    const baru = cocok.filter((e) => !sudah.has(e));
    const calon = baru.length ? baru : cocok;
    const soal = calon.find((e) => e.question && layar.isi.includes(bersih(e.question))) ?? calon[0];
    if (!soal) throw new Error(`Soal tidak ditemukan di materi: ${layar.isi.slice(0, 80)}`);
    sudah.add(soal);
    return soal;
  };
  if (layar.pasang) return { jenis: 'match', soal: cari((e) => e.type === 'match' && e.pairs.every(([a]) => layar.isi.includes(a))) };
  if (layar.ketik) return { jenis: 'write', soal: cari((e) => e.type === 'write' && layar.isi.includes(e.question)) };
  if (layar.opsi.length) {
    return { jenis: 'opsi', soal: cari((e) => e.options && e.options.length === layar.opsi.length && e.options.every((o) => layar.opsi.includes(bersih(o)))) };
  }
  return { jenis: 'info' };
}

/** Menjawab satu soal dengan benar, lalu memeriksa dan lanjut. `salah` memilih jawaban yang keliru. */
async function satuSoal(p, pelajaran, sudah, { diamSoal = 0.1, diamUmpan = 0.1, salah = false, tanda } = {}) {
  await p.diam(diamSoal);
  const { jenis, soal } = await baca(p, pelajaran, sudah);
  if (jenis === 'habis') return jenis;
  if (jenis === 'info') {
    await p.ketuk(tombol('Next'), { cepat: true });
    return jenis;
  }
  if (jenis === 'match') {
    for (const [a, b] of soal.pairs) {
      for (const [kolom, teks] of [[1, a], [2, b]]) {
        await p.ketuk(`[...document.querySelectorAll('.pasang__kolom:nth-child(${kolom}) button')].find((x) => x.textContent.trim() === ${JSON.stringify(teks)})`, { cepat: true });
      }
      p.suara('match');
      await p.diam(0.35);
    }
    await p.diam(0.5);
    await p.ketuk(tombol('Next'));
    return jenis;
  }
  if (jenis === 'write') await p.ketik('.soal input', soal.answer[0]);
  else await p.ketuk(OPSI(soal.options[salah ? 1 : 0].replaceAll('*', '')));
  await p.diam(0.3);
  await p.ketuk(tombol('Check'));
  p.suara(salah ? 'wrong' : 'correct');
  if (tanda) p.tanda(tanda);
  await p.diam(diamUmpan);
  await p.ketuk(tombol('Next'));
  return jenis;
}

/** Membuka pelajaran pertama sampai soal yang memenuhi `sampai` (dipakai di dalam `lompati`). */
async function majuSampai(p, pelajaran, sudah, sampai) {
  for (let i = 0; i < 25; i += 1) {
    if (await p.jalankan(sampai)) return;
    await satuSoal(p, pelajaran, sudah);
    await tidur(250);
  }
  throw new Error(`Tidak sampai: ${sampai}`);
}

async function bukaPelajaran(p) {
  await klik(p, `document.querySelector('[data-pelajaran]')`, 0.9);
  await klik(p, tombol('Start'));
  await p.tunggu('soal', `!!document.querySelector('.soal')`);
}

async function keluarPelajaran(p) {
  await klik(p, `document.querySelector('[aria-label="Close lesson"]')`);
  await p.jalankan(`[...document.querySelectorAll('[role=alertdialog] button')].find((b) => b.textContent.trim() === 'Leave')?.click()`);
  await p.tunggu('peta', PETA);
}

/** Titik goresan kana dalam piksel layar. */
export async function goresanKana(p, ch) {
  const data = JSON.parse(fs.readFileSync(path.join(PROYEK, 'public/data/goresan_ja.json'), 'utf8'));
  const k = await p.jalankan(`(() => { const b = document.querySelector('.papan__kisi').getBoundingClientRect(); return { x: b.x, y: b.y, w: b.width }; })()`);
  return data.huruf[ch].map((g) => Array.from({ length: g.length / 2 }, (_, i) => ({ x: k.x + g[2 * i] * k.w / 1024, y: k.y + g[2 * i + 1] * k.w / 1024 })));
}

/** Memilih tahap latihan menulis lalu menggores semua garisnya. */
async function tulis(p, tahap, garis, ch) {
  await p.ketuk(tombol(tahap));
  await p.tunggu('papan', `!!document.querySelector('.papan__kisi')`);
  await p.diam(1);
  for (const g of await garis(p, ch)) { await p.gores(g); await tidur(150); }
  p.suara('correct');
  await p.diam(2);
}

/** Membuka halaman latihan menulis sebuah aksara dari atas, tanpa direkam. */
export async function bukaAksara(p, ch) {
  await p.pergi(`#/menulis/huruf/${encodeURIComponent(ch)}`);
  await p.tunggu('animasi', `!!document.querySelector('.animasi')`, 30000);
  await p.jalankan('scrollTo(0, 0)');
}

/** Panggilan dengan Momo: menunggu giliran pelajar, lalu mematikan baris arti (bahasa Indonesia) dengan tombolnya. */
async function tersambung(p) {
  await p.tunggu('giliranmu', BANTUAN, 40000);
  await klik(p, tombol('Meaning'), 0.8);
}

/** Satu soal sebuah bahasa sebagai foto untuk adegan "tiga bahasa". */
const fotoSoal = (kode, sampai) => async (p) => {
  const sudah = new Set();
  await p.lompati(async () => {
    await pilihBahasa(p, kode);
    await bukaPelajaran(p);
    await majuSampai(p, SOAL[kode], sudah, sampai);
  });
  await p.diam(4);
  await p.lompati(() => keluarPelajaran(p));
};
/** Soal "dengar lalu pilih": tombol suara besar, tanpa arti bahasa Indonesia. */
const DENGAR = `!!document.querySelector('.dengar') && !!document.querySelector('.opsi-daftar')`;

/** Peta dengan panel pelajaran terbuka (tablet dan laptop). */
async function peta(p) {
  await p.diam(1);
  await p.ketuk(`document.querySelector('[data-pelajaran]')`, { cepat: true });
  await p.diam(3.5);
}

/**
 * Sesi Chrome. Tiap sesi berprofil baru; klip di dalamnya berurutan karena keadaan aplikasi terbawa.
 * `mode`: false = mulai di layar pilih mode. `jeda`: lama sorotan tombol (0 = tanpa sorotan).
 */
const SESI = {
  utama: {
    mode: false,
    klip: {
      // Tombol bahasa tampilan di layar pertama: Indonesia lalu kembali Inggris.
      async bahasaUi(p) {
        p.tanda('layar');
        await p.diam(1);
        await p.ketuk(TAMPIL('Bahasa Indonesia'));
        await p.diam(1.5);
        await p.ketuk(TAMPIL('English'));
        await p.diam(2);
        p.tanda('akhir');
      },
      async mode(p) {
        p.tanda('layar');
        await p.diam(5);
        p.tanda('pilih');
        await p.diam(0.5);
        await p.ketuk(tombolAwal('Kid'));
        await p.tunggu('peta', PETA);
        await p.diam(4);
      },
      // Pindah bahasa yang dipelajari, lalu tombol Play.
      async tombolMain(p) {
        p.tanda('peta');
        await p.diam(1);
        for (const urutan of [1, 2, 0]) {
          await p.ketuk(BAHASA(urutan));
          await p.diam(1.6);
        }
        p.tanda('main');
        await p.diam(0.3);
        await p.ketuk(`document.querySelector('.main-bar__main')`);
        const sudah = new Set();
        await p.lompati(async () => {
          await p.tunggu('pelajaran', `!!document.querySelector('.soal')`);
          await majuSampai(p, SOAL.zh, sudah, DENGAR);
        });
        p.tanda('buka');
        await p.diam(3);
        await p.lompati(() => keluarPelajaran(p));
      },
      // Pelajaran hiragana pertama: satu jawaban benar, satu salah, pasangkan, lalu hasil.
      async pelajaran(p) {
        const sudah = new Set();
        await p.lompati(async () => {
          await pilihBahasa(p, 'ja');
          await bukaPelajaran(p);
          await majuSampai(p, SOAL.ja, sudah, `!!document.querySelector('.opsi-daftar')`);
        });
        p.tanda('dengar');
        await satuSoal(p, SOAL.ja, sudah, { diamSoal: 1.6, diamUmpan: 2, tanda: 'umpan' });
        p.tanda('salah');
        await satuSoal(p, SOAL.ja, sudah, { diamSoal: 1, diamUmpan: 3, salah: true, tanda: 'umpanSalah' });
        await p.lompati(() => majuSampai(p, SOAL.ja, sudah, `!!document.querySelector('.pasang')`));
        p.tanda('pasang');
        await satuSoal(p, SOAL.ja, sudah, { diamSoal: 1.2 });
        await p.lompati(() => majuSampai(p, SOAL.ja, sudah, `!document.querySelector('.soal')`));
        p.tanda('hasil');
        p.suara('complete', 0.2);
        await p.diam(4.5);
        await p.ketuk(tombol('Next'));
        await p.tunggu('peta', PETA);
        await p.diam(0.8);
      },
      // Buku kesalahan berisi soal yang tadi salah.
      async ulang(p) {
        // Dibuka di luar rekaman: peta kursus Jepang masih menampilkan judul pelajaran berbahasa Indonesia.
        await p.lompati(async () => {
          await p.pergi('#/peta');
          await klik(p, `document.querySelector('.main-bar__buku')`);
          await p.tunggu('buku', `!!document.querySelector('.buku__baris')`);
          await p.jalankan('scrollTo(0, 0)');
        });
        p.tanda('buku');
        await p.diam(3);
        p.tanda('latihan');
        await p.diam(0.8);
        await p.ketuk(tombol('Practice'));
        await p.tunggu('soal', `!!document.querySelector('.opsi-daftar')`);
        await p.diam(1.5);
        const { soal } = await baca(p, SOAL.ja, new Set());
        await p.ketuk(OPSI(soal.options[0]));
        await p.ketuk(tombol('Check'));
        p.suara('correct');
        p.tanda('umpanUlang');
        await p.diam(2.5);
        await p.lompati(async () => { await klik(p, tombol('Next')); await klik(p, tombol('Next')); });
      },
      // Kamus Mandarin: cari lewat pinyin, buka detail kata dan aksara.
      async kamus(p) {
        await p.lompati(async () => {
          await pilihBahasa(p, 'zh');
          await p.pergi('#/kamus');
          await p.tunggu('kolom cari', `!!document.querySelector('input')`);
          await p.ketik('input', 'pengyou');
          await p.tunggu('hasil cari', `!!document.querySelector('.baris-kata')`, 30000);
          await klik(p, `(() => { const b = document.querySelector('.baris-kata'); return b.querySelector('a, button') ?? b.closest('a, button') ?? b; })()`);
          await p.tunggu('detail kata', `document.body.textContent.includes('Example sentences')`, 30000);
          await p.pergi('#/kamus/huruf/%E5%A5%BD');
          await p.tunggu('detail aksara', `document.querySelectorAll('.goresan').length >= 6 && !!document.querySelector('.baris-kata')`, 30000);
          await p.pergi('#/kamus');
          await p.jalankan(`document.querySelector('[aria-label="Clear search"]')?.click()`);
          await p.pergi('#/peta');
          await p.jalankan('scrollTo(0, 0)');
        });
        await p.diam(0.6);
        await p.ketuk(tab('Words'));
        await p.tunggu('kolom cari', `!!document.querySelector('input')`);
        await p.diam(1);
        p.tanda('ketik');
        await p.ketik('input', 'pengyou');
        await p.tunggu('hasil cari', `!!document.querySelector('.baris-kata')`, 30000);
        await p.diam(2);
        p.tanda('detail');
        await p.ketuk(`[...document.querySelectorAll('.baris-kata')].map((b) => b.querySelector('a, button') ?? b.closest('a, button') ?? b)[0]`);
        await p.diam(5.5);
        p.tanda('huruf');
        await p.pergi('#/kamus/huruf/%E5%A5%BD');
        await p.tunggu('aksara', `document.querySelectorAll('.goresan').length >= 6`, 30000);
        await p.jalankan('scrollTo(0, 0)');
        await p.diam(6);
      },
      // Menulis hiragana: lihat, jiplak, dari ingatan.
      async menulis(p) {
        await p.lompati(async () => { await pilihBahasa(p, 'ja'); await bukaAksara(p, 'あ'); });
        p.tanda('lihat');
        await p.diam(4.5);
        p.tanda('jiplak');
        await tulis(p, 'Trace', goresanKana, 'あ');
        p.tanda('ingatan');
        await p.diam(0.3);
        await tulis(p, 'From memory', goresanKana, 'あ');
      },
      // Menulis Hanzi juga bisa.
      async hanzi(p) {
        await p.lompati(async () => { await pilihBahasa(p, 'zh'); await bukaAksara(p, '大'); });
        p.tanda('lihat');
        await p.diam(1);
        p.tanda('jiplak');
        await tulis(p, 'Trace', goresanAksara, '大');
      },
      // Video Call Jepang dengan Momo di Mode Anak: Help, lalu mengetik romaji.
      async panggilan(p) {
        // Mulai dari halaman menulis supaya peta kursus Jepang (judul pelajaran Indonesia) tidak masuk rekaman.
        await p.lompati(async () => {
          await pilihBahasa(p, 'ja');
          await p.pergi('#/menulis');
          await p.tunggu('daftar kana', `!!document.querySelector('a.tulis__huruf')`, 30000);
          await p.jalankan('scrollTo(0, 0)');
        });
        p.tanda('hub');
        await p.diam(0.6);
        await p.ketuk(tab('Video Call'));
        await p.tunggu('hub', `!!document.querySelector('.kartu-tokoh')`);
        await p.diam(1.5);
        p.tanda('tokoh');
        await p.diam(0.4);
        await p.ketuk(MOMO);
        await p.diam(1);
        await p.ketuk(TOPIK);
        await p.tunggu('dering', `!!document.querySelector('.telepon__dering')`);
        p.tanda('dering');
        await p.diam(1.2);
        await p.lompati(() => tersambung(p));
        p.tanda('giliran');
        await p.diam(2.5);
        p.tanda('bantuan');
        await p.diam(0.3);
        await p.ketuk(tombolAwal('Help'));
        await p.diam(3);
        await p.lompati(() => klik(p, tombolAwal('Help')));
        p.tanda('ketik');
        await p.sorot(`document.querySelector('${KOLOM}')`, 1.2);
        await p.ketik(KOLOM, 'hajimemashite watashi wa andi desu');
        await p.diam(1);
        await p.ketuk(tombol('Send'));
        p.suara('correct', 0.1);
        p.tanda('kirim');
        await p.diam(0.8);
        await p.tunggu('giliran berikut', BANTUAN, 40000);
        await p.diam(3);
        await p.lompati(() => p.pergi('#/panggilan'));
      },
      async profil(p) {
        await p.lompati(async () => {
          await pilihBahasa(p, 'zh');
          await p.pergi('#/profil');
          await p.tunggu('profil', `!!${tombol('Save a backup file')}`);
          await p.jalankan('scrollTo(0, 0)');
        });
        p.tanda('simpan');
        await p.diam(0.5);
        await p.jalankan(`(${tombol('Save a backup file')}).scrollIntoView({ block: 'center' })`);
        await p.diam(1);
        await p.ketuk(tombol('Save a backup file'));
        await p.diam(4);
      },
    },
  },
  // Video Call untuk promosi: jawaban diketik dengan kana, tanpa sorotan.
  panggil: {
    jeda: 0,
    klip: {
      async hpPanda(p) {
        await p.lompati(async () => {
          await pilihBahasa(p, 'ja');
          await p.pergi('#/panggilan');
          await p.tunggu('hub', `!!document.querySelector('.kartu-tokoh')`);
        });
        await p.diam(0.5);
        p.tanda('hub');
        await p.diam(1.2);
        await p.ketuk(MOMO);
        await p.diam(1.2);
        await p.ketuk(TOPIK);
        await p.lompati(() => tersambung(p));
        await p.diam(1.5);
        p.tanda('ketik');
        await p.ketik(KOLOM, 'はじめまして。わたしはアンディです。');
        await p.diam(0.8);
        await p.ketuk(tombol('Send'));
        p.suara('correct', 0.1);
        p.tanda('kirim');
        await p.diam(0.8);
        await p.tunggu('giliran berikut', BANTUAN, 40000);
        await p.diam(3);
      },
    },
  },
  // Menulis dengan urutan goresan yang salah lalu benar.
  salahUrut: {
    jeda: 0,
    klip: {
      async tulisSalah(p) {
        await p.lompati(async () => {
          await pilihBahasa(p, 'ja');
          await bukaAksara(p, 'あ');
          await klik(p, tombol('Trace'));
          await p.tunggu('papan', `!!document.querySelector('.papan__kisi')`);
          await p.jalankan('scrollTo(0, 0)');
        });
        const garis = await goresanKana(p, 'あ');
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
      },
    },
  },
  foto: {
    jeda: 0,
    klip: {
      async hpPeta(p) { await p.diam(3); },
      hpMandarin: fotoSoal('zh', DENGAR),
      hpInggris: fotoSoal('en', DENGAR),
      hpJepang: fotoSoal('ja', `!!document.querySelector('.opsi-daftar')`),
    },
  },
  tablet: { ukuran: TABLET, jeda: 0, klip: { tbPeta: peta } },
  laptop: { ukuran: LAPTOP, jeda: 0, klip: { lpPeta: peta } },
  // Petunjuk pasang hanya tampil di iPhone dan iPad, jadi sesi ini mengaku sebagai iPhone.
  iphone: {
    ua: UA_IPHONE,
    klip: {
      async pasang(p) {
        await p.tunggu('petunjuk pasang', `document.body.textContent.includes('Add to your Home Screen')`);
        await tidur(800);
        p.tanda('petunjuk');
        await p.diam(1);
        await p.sorot(`[...document.querySelectorAll('h2, h3, p')].find((e) => e.textContent === 'Add to your Home Screen').closest('[class*=kartu]')`, 5);
      },
    },
  },
};

/** Merekam semua sesi (atau yang disebut saja; klip sesi lain dipertahankan). */
export async function rekamAnak(folder, hanya = []) {
  fs.mkdirSync(folder, { recursive: true });
  const unduhan = path.join(folder, 'unduhan');
  fs.mkdirSync(unduhan, { recursive: true });
  const berkas = path.join(folder, 'klip-anak.json');
  const hasil = hanya.length && fs.existsSync(berkas) ? JSON.parse(fs.readFileSync(berkas, 'utf8')) : {};
  for (const [nama, sesi] of Object.entries(SESI)) {
    if (hanya.length && !hanya.includes(nama)) continue;
    console.log(`sesi ${nama}`);
    const chrome = await bukaChrome(sesi.ukuran ?? HP);
    try {
      await chrome.kirim('Page.addScriptToEvaluateOnNewDocument', { source: TAMPILAN });
      await chrome.kirim('Browser.setDownloadBehavior', { behavior: 'allow', downloadPath: unduhan });
      if (sesi.ua) {
        await chrome.kirim('Emulation.setUserAgentOverride', { userAgent: sesi.ua });
        await chrome.kirim('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
      }
      await sesiUji(chrome);
      await chrome.kirim('Page.navigate', { url: SITUS });
      await tunggu('pilih mode', () => chrome.jalankan(`document.querySelector('h1')?.textContent === "Who's playing?"`), 40000);
      await chrome.jalankan(`navigator.serviceWorker.ready.then(() => true)`);
      // Garis fokus hanya untuk pemakai papan ketik; di HP yang disentuh tidak tampil, jadi disembunyikan di rekaman.
      await chrome.jalankan(`document.head.insertAdjacentHTML('beforeend', '<style>*:focus, *:focus-visible { outline: none !important; }</style>')`);
      if (sesi.mode !== false) {
        await chrome.jalankan(`${tombolAwal('Kid')}.click()`);
        await tunggu('peta', () => chrome.jalankan(PETA), 40000);
        await tidur(1000);
      }
      const p = buatPerekam(chrome, folder, { jedaKetuk: sesi.jeda ?? JEDA_KETUK });
      for (const [klip, aksi] of Object.entries(sesi.klip)) {
        try {
          hasil[klip] = await p.rekam(klip, () => aksi(p));
        } catch (galat) {
          const { data } = await chrome.kirim('Page.captureScreenshot', { format: 'png' });
          fs.writeFileSync(path.join(folder, `galat-${klip}.png`), Buffer.from(data, 'base64'));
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
  if (!folder) { console.error('Pemakaian: rekam-anak.mjs <folder-sementara> [sesi ...]'); process.exit(1); }
  rekamAnak(path.resolve(folder), hanya).then(() => process.exit(0), (g) => { console.error(g.message); process.exit(1); });
}
