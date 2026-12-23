// Rekaman untuk video "Video Call + menulis": layar ASLI situs berbahasa Inggris di ukuran HP. Satu-satunya yang
// ditiru adalah mesin pengenal suara browser (Chrome tanpa tampilan tidak punya mikrofon): layarnya tetap layar
// aplikasi, dan tidak ada suara yang dikirim ke mana pun. Profil Chrome sementara dan baru (tanpa data pribadi).
// Hasil: <folder>/klip-callwrite.json.
//
// Pemakaian:  node --experimental-websocket tools/video/rekam-callwrite.mjs <folder-sementara> [sesi ...]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { bukaChrome, tidur, tunggu } from './chrome.mjs';
import { sesiUji } from './sesi-uji.mjs';
import { SITUS, buatPerekam, goresanAksara, tombol, tombolAwal } from './rekam.mjs';
import { MOMO, TAMPILAN, TOPIK, bukaAksara, goresanKana, pilihBahasa } from './rekam-anak.mjs';

const HP = { lebar: 390, tinggi: 844, skala: 3, hp: true };
/** Layar telepon direkam lebih pendek, supaya kartu ucapan dan tombol jawab muat bersama dalam satu perbesaran. */
const HP_PENDEK = { ...HP, tinggi: 600 };
const PETA = `!!document.querySelector('[data-pelajaran]')`;
const KOLOM = 'input.telepon__kolom';
const BANTUAN = `!!${tombolAwal('Help')}`; // tombol aktif = giliran pelajar
const UCAPAN = 'はじめまして。わたしはアンディです。';
/** Jarak antar titik goresan (px): kecil supaya garis terlihat tumbuh, bukan melompat. */
const LANGKAH = 16;

/** Mesin pengenal suara tiruan: "Wait..." 1,5 detik, lalu mendengar, lalu "mendengar" isi `window.__ucapan`. */
export const PENGENAL_TIRUAN = `(() => {
  class Pengenal {
    start() {
      this.jadwal = [];
      const nanti = (md, fn) => this.jadwal.push(setTimeout(fn, md));
      nanti(900, () => this.onstart?.());
      nanti(1500, () => this.onaudiostart?.());
      nanti(3300, () => this.onresult?.({ results: [[{ transcript: window.__ucapan ?? '' }]] }));
    }
    stop() { this.abort(); setTimeout(() => this.onend?.(), 80); }
    abort() { (this.jadwal ?? []).forEach(clearTimeout); }
  }
  window.SpeechRecognition = Pengenal;
  window.webkitSpeechRecognition = Pengenal;
})()`;

async function klik(p, ekspresi, jeda = 0.45) {
  await p.tunggu(`elemen ${ekspresi}`, `!!(${ekspresi})`);
  await p.jalankan(`(${ekspresi}).click()`);
  await tidur(jeda * 1000);
}

/** Hub Video Call kursus Jepang, tanpa direkam. */
async function keHub(p) {
  await pilihBahasa(p, 'ja');
  await p.pergi('#/panggilan');
  await p.tunggu('hub', `!!document.querySelector('.kartu-tokoh')`);
  await p.jalankan('scrollTo(0, 0)');
}

/** Menunggu giliran pelajar lalu mematikan baris arti (bahasa Indonesia). */
async function tersambung(p) {
  await p.tunggu('giliranmu', BANTUAN, 40000);
  await klik(p, tombol('Meaning'), 0.8);
}

/** Semua goresan sebuah aksara, satu per satu. */
async function goresSemua(p, garis) {
  for (const g of garis) { await p.gores(g, LANGKAH); await tidur(220); }
  p.suara('correct');
  p.tanda('selesai');
}

/** Membuka latihan sebuah aksara langsung di tahap `tahap`, tanpa direkam. */
async function bukaTahap(p, ch, tahap) {
  await bukaAksara(p, ch);
  await klik(p, tombol(tahap));
  await p.tunggu('papan', `!!document.querySelector('.papan__kisi')`);
  await p.jalankan('scrollTo(0, 0)');
  await tidur(400);
}

/** Letak papan menulis (piksel layar HP), dicatat supaya kamera bisa diatur. */
const catatPapan = async (p, nama) => {
  const r = await p.jalankan(`(() => { const b = (document.querySelector('.papan__kisi') ?? document.querySelector('.animasi svg')).getBoundingClientRect(); return [b.x, b.y, b.width, b.height].map(Math.round); })()`);
  console.log(`  papan ${nama}: ${r.join(' ')}`);
};

const SESI = {
  // Mode Dewasa: pilih teman, berdering, menjawab dengan mikrofon.
  dewasa: {
    mode: 'Grown-up',
    ukuran: HP_PENDEK,
    klip: {
      async cwPilih(p) {
        await p.lompati(() => keHub(p));
        await p.diam(0.3);
        await p.jalankan(`scrollTo(0, (${MOMO}).getBoundingClientRect().top - 300)`);
        p.tanda('hub');
        await p.diam(0.4);
        await p.ketuk(MOMO);
        p.tanda('dipilih');
        await p.diam(0.7);
        await p.ketuk(TOPIK);
        await p.tunggu('dering', `!!document.querySelector('.telepon__dering')`);
        p.tanda('dering');
        await p.diam(1.5);
        p.tanda('akhirDering');
      },
      async cwMik(p) {
        await p.lompati(() => tersambung(p));
        await p.jalankan(`window.__ucapan = ${JSON.stringify(UCAPAN)}`);
        p.tanda('bicara');
        await p.diam(2);
        p.tanda('mik');
        await p.ketuk(`document.querySelector('.tombol-mik')`);
        p.tanda('tunggu');
        await p.tunggu('mendengarkan', `document.querySelector('.telepon__sementara')?.textContent.startsWith('Listening')`);
        p.tanda('dengar');
        await p.tunggu('teks terdengar', `document.querySelector('.telepon__sementara')?.textContent.startsWith('はじめ')`);
        p.tanda('terdengar');
        await p.tunggu('jawaban terkirim', `!!document.querySelector('.telepon__jawabanmu')`, 30000);
        p.suara('correct', 0.1);
        p.tanda('terkirim');
        await p.tunggu('giliran berikut', BANTUAN, 40000);
        await p.diam(2.5);
        p.tanda('akhir');
      },
    },
  },
  // Mode Anak: mengetik, koreksi ramah, Bantuan, ringkasan XP.
  anak: {
    mode: 'Kid',
    ukuran: HP_PENDEK,
    klip: {
      async cwKetik(p) {
        await p.lompati(async () => {
          await keHub(p);
          await klik(p, MOMO);
          await klik(p, TOPIK);
          await tersambung(p);
        });
        p.tanda('ketik');
        await p.diam(0.4);
        await p.ketik(KOLOM, 'hajimemashite watashi wa andi desu');
        await p.diam(0.3);
        p.tanda('kirim');
        await p.ketuk(tombol('Send'));
        p.suara('correct', 0.1);
        p.tanda('terkirim');
        await p.tunggu('giliran berikut', BANTUAN, 40000);
        await p.diam(2);
        p.tanda('akhir');
      },
      async cwSalah(p) {
        p.tanda('ketik');
        await p.diam(0.3);
        await p.ketik(KOLOM, 'neko desu');
        await p.diam(0.4);
        await p.ketuk(tombol('Send'));
        p.suara('wrong', 0.1);
        p.tanda('koreksi');
        await p.tunggu('giliran berikut', BANTUAN, 40000);
        // Koreksi berada di atas kartu; digulir supaya terlihat utuh.
        await p.jalankan(`document.querySelector('.telepon__koreksi').scrollIntoView({ block: 'start' })`);
        await p.diam(2.5);
        p.tanda('bantuan');
        await p.ketuk(tombolAwal('Help'));
        p.tanda('panel');
        await p.diam(1.6);
        await p.ketuk(tombol('Use'));
        p.suara('correct', 0.1);
        p.tanda('pakai');
        await p.tunggu('giliran berikut', BANTUAN, 40000);
        await p.diam(1);
        p.tanda('akhir');
      },
      async cwRingkasan(p) {
        await p.diam(0.2);
        await p.ketuk(tombol('End call'));
        await p.tunggu('ringkasan', `!!document.querySelector('.ringkasan')`);
        p.tanda('ringkasan');
        p.suara('complete', 0.1);
        await p.diam(3);
        p.tanda('akhir');
      },
    },
  },
  // Menulis: Watch dan Trace Hanzi, goresan salah pada kana, lalu kanji dari ingatan.
  tulis: {
    mode: 'Kid',
    klip: {
      async cwLihat(p) {
        await p.lompati(async () => { await pilihBahasa(p, 'zh'); await bukaAksara(p, '好'); });
        await catatPapan(p, 'lihat');
        await p.jalankan(`document.querySelector('.animasi__putar').click()`); // mulai dari goresan pertama
        p.tanda('mulai');
        await p.tunggu('animasi selesai', `!document.querySelector('.animasi .goresan--bayang')`, 30000);
        p.tanda('selesai');
        await p.diam(1);
      },
      async cwJiplak(p) {
        await p.lompati(() => bukaTahap(p, '好', 'Trace'));
        await catatPapan(p, 'jiplak');
        const garis = await goresanAksara(p, '好');
        p.tanda('mulai');
        await p.diam(0.3);
        await goresSemua(p, garis);
        await p.diam(1.5);
      },
      async cwMerah(p) {
        await p.lompati(async () => { await pilihBahasa(p, 'ja'); await bukaTahap(p, 'あ', 'Trace'); });
        await catatPapan(p, 'merah');
        const garis = await goresanKana(p, 'あ');
        await p.diam(0.3);
        p.tanda('mulai');
        await p.gores(garis[2], LANGKAH); // goresan ketiga didahulukan: ditolak (tinta memerah sebentar)
        p.tanda('merah');
        await p.diam(0.8);
        p.tanda('benar');
        await goresSemua(p, garis);
        await p.diam(1.5);
      },
      async cwIngat(p) {
        await p.lompati(() => bukaTahap(p, '山', 'From memory'));
        await catatPapan(p, 'ingat');
        const garis = await goresanKana(p, '山');
        p.tanda('mulai');
        await p.diam(0.6);
        await goresSemua(p, garis);
        await p.diam(2);
      },
    },
  },
};

/** Merekam semua sesi (atau yang disebut saja; klip sesi lain dipertahankan). */
export async function rekamCallwrite(folder, hanya = []) {
  fs.mkdirSync(folder, { recursive: true });
  const berkas = path.join(folder, 'klip-callwrite.json');
  const hasil = hanya.length && fs.existsSync(berkas) ? JSON.parse(fs.readFileSync(berkas, 'utf8')) : {};
  for (const [nama, sesi] of Object.entries(SESI)) {
    if (hanya.length && !hanya.includes(nama)) continue;
    console.log(`sesi ${nama}`);
    const ukuran = sesi.ukuran ?? HP;
    const chrome = await bukaChrome(ukuran);
    try {
      await chrome.kirim('Page.addScriptToEvaluateOnNewDocument', { source: `${TAMPILAN};\n${PENGENAL_TIRUAN}` });
      await sesiUji(chrome);
      await chrome.kirim('Page.navigate', { url: SITUS });
      await tunggu('pilih mode', () => chrome.jalankan(`document.querySelector('h1')?.textContent === "Who's playing?"`), 40000);
      await chrome.jalankan(`navigator.serviceWorker.ready.then(() => true)`);
      // Garis fokus hanya untuk pemakai papan ketik; di HP yang disentuh tidak tampil, jadi disembunyikan di rekaman.
      await chrome.jalankan(`document.head.insertAdjacentHTML('beforeend', '<style>*:focus, *:focus-visible { outline: none !important; }</style>')`);
      await chrome.jalankan(`${tombolAwal(sesi.mode)}.click()`);
      await tunggu('peta', () => chrome.jalankan(PETA), 40000);
      await tidur(1000);
      const p = buatPerekam(chrome, folder, { jedaKetuk: 0.5 });
      for (const [klip, aksi] of Object.entries(sesi.klip)) {
        try {
          hasil[klip] = { ...await p.rekam(klip, () => aksi(p)), ukuran };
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
  if (!folder) { console.error('Pemakaian: rekam-callwrite.mjs <folder-sementara> [sesi ...]'); process.exit(1); }
  rekamCallwrite(path.resolve(folder), hanya).then(() => process.exit(0), (g) => { console.error(g.message); process.exit(1); });
}
