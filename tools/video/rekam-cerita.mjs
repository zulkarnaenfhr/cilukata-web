// Rekaman untuk video promosi "cerita" dan video tutorial: layar ASLI situs, tampilan berbahasa Indonesia, sesi akun
// tiruan dengan server akun diblokir, pengenal suara ditiru. Hasil: <folder>/klip-cerita.json.
import fs from 'node:fs';
import path from 'node:path';
import { bukaChrome, tidur, tunggu } from './chrome.mjs';
import { sesiUji } from './sesi-uji.mjs';
import { SITUS, bacaSoal, buatPerekam, goresanAksara, satuSoal, tombol, tombolAwal } from './rekam.mjs';
import { TAMPILAN, bukaAksara } from './rekam-anak.mjs';
import { PENGENAL_TIRUAN } from './rekam-callwrite.mjs';

export const HP = { lebar: 390, tinggi: 760, skala: 3, hp: true };
const PETA = `!!document.querySelector('[data-pelajaran]')`;
const BANTUAN = `!!${tombolAwal('Bantuan')}`;
const tab = (teks) => `[...document.querySelectorAll('nav a, nav button')].find((b) => b.textContent.trim() === '${teks}')`;
const TEMAN = `[...document.querySelectorAll('.kartu-tokoh')].find((e) => e.textContent.includes('Xiongxiong')).closest('button')`;
const TOPIK = `[...document.querySelectorAll('.hub__topik')].at(-1).querySelector('button')`;
const pelajaran = bacaSoal('course.json')[0];

const klik = async (p, e, jeda = 0.6) => { await p.tunggu(`elemen ${e}`, `!!(${e})`); await p.jalankan(`(${e}).click()`); await tidur(jeda * 1000); };
const atas = (p) => p.jalankan(`scrollTo(0, 0); document.querySelectorAll('*').forEach((e) => { if (e.scrollTop) e.scrollTop = 0; })`);
const rute = async (p, r, syarat) => { await p.pergi(r); await p.tunggu(r, syarat, 40000); await tidur(700); };

async function tersambung(p) {
  await p.tunggu('giliran', BANTUAN, 40000);
  await p.jalankan(`(() => { const b = ${tombol('Arti')}; if (b && b.getAttribute('aria-pressed') === 'false') b.click(); })()`);
  await tidur(400);
}
const bukaHub = (p) => rute(p, '#/panggilan', `!!document.querySelector('.kartu-tokoh')`).then(() => atas(p));

const anak = {
  async peta(p) {
    await rute(p, '#/peta', PETA);
    await atas(p);
    p.tanda('mulai');
    await p.diam(1.2);
    await p.gulir(330, 2.2);
    await p.diam(1.2);
    p.tanda('akhir');
  },
  async soal(p) {
    await p.lompati(() => rute(p, '#/peta', PETA));
    p.tanda('mulai');
    await p.diam(0.6);
    await p.ketuk(`document.querySelector('[data-pelajaran]')`);
    await p.diam(0.9);
    await p.ketuk(`${tombol('Mulai')} ?? ${tombol('Ulangi pelajaran')}`);
    await p.tunggu('soal', `!!document.querySelector('.soal')`);
    p.tanda('soal');
    await p.lompati(async () => {
      for (let i = 0; i < 8 && !await p.jalankan(`!!document.querySelector('.opsi-daftar')`); i += 1) await satuSoal(p, pelajaran, { diamSoal: 0.1, diamUmpan: 0.1 });
    });
    p.tanda('jawab');
    await satuSoal(p, pelajaran, { diamSoal: 1.2, diamUmpan: 1.8 });
    p.tanda('terjawab');
    await p.lompati(async () => {
      for (let i = 0; i < 20 && await p.jalankan(`!!document.querySelector('.soal')`); i += 1) await satuSoal(p, pelajaran, { diamSoal: 0.1, diamUmpan: 0.1 });
      await p.tunggu('stiker', `document.body.textContent.includes('Stiker baru')`, 20000);
    });
    p.tanda('hasil');
    p.suara('complete');
    await p.diam(3.2);
    p.tanda('akhir');
    await p.lompati(async () => { await klik(p, tombol('Lanjut'), 1); await p.tunggu('peta', PETA); });
  },
  async nulis(p) {
    await p.lompati(() => rute(p, '#/menulis', `!!document.querySelector('.tulis__semua') || document.querySelectorAll('button, a').length > 10`));
    await atas(p);
    p.tanda('daftar');
    await p.diam(2);
    await p.lompati(async () => { await bukaAksara(p, '好'); await p.tunggu('animasi', `!!document.querySelector('.animasi')`, 30000); await tidur(200); });
    p.tanda('lihat');
    await p.diam(3.2);
    p.tanda('jiplak');
    await p.ketuk(tombol('Jiplak'));
    await p.tunggu('papan', `!!document.querySelector('.papan__kisi')`);
    await atas(p);
    await p.diam(0.8);
    p.tanda('gores');
    for (const g of await goresanAksara(p, '好')) { await p.gores(g, 22); await tidur(150); }
    p.suara('correct');
    p.tanda('selesai');
    await p.diam(1.8);
    p.tanda('akhir');
  },
  async telepon(p) {
    await p.lompati(() => bukaHub(p));
    p.tanda('mulai');
    await p.diam(1.6);
    await p.ketuk(TEMAN);
    await p.diam(1.4);
    p.tanda('dipilih');
    await p.lompati(async () => { await klik(p, TOPIK); await tersambung(p); });
    p.tanda('sambung');
    await p.diam(2);
    p.tanda('bantuan');
    await p.ketuk(tombolAwal('Bantuan'));
    await p.diam(1.8);
    await p.ketuk(`document.querySelector('.telepon__contoh button.btn')`);
    p.tanda('kirim');
    await p.tunggu('balasan', BANTUAN, 40000);
    p.suara('correct');
    await p.diam(2.6);
    p.tanda('akhir');
    await p.lompati(async () => { await klik(p, tombol('Akhiri'), 1); await p.jalankan(`location.hash = '#/peta'`); });
  },
  async kamus(p) {
    await p.lompati(async () => { await rute(p, '#/kamus', `!!document.querySelector('input')`); await tidur(1500); });
    p.tanda('mulai');
    await p.diam(1);
    await p.ketik('input', 'teman', 200);
    await p.lompati(() => p.tunggu('hasil', `!!document.querySelector('.baris-kata')`, 30000));
    p.tanda('hasil');
    await p.diam(1.8);
    await p.ketuk(`document.querySelector('a[href*="#/kamus/kata/"]')`);
    await p.tunggu('kata', `location.hash.includes('/kamus/kata/')`);
    await p.diam(2.4);
    await p.gulir(300, 1.4);
    await p.diam(1);
    p.tanda('akhir');
  },
  async profil(p) {
    await p.lompati(() => rute(p, '#/profil', `document.body.textContent.includes('Stiker saya')`));
    await atas(p);
    p.tanda('mulai');
    await p.diam(1.6);
    await p.jalankan(`[...document.querySelectorAll('h2, h3')].find((h) => h.textContent.includes('Stiker saya')).scrollIntoView({ block: 'start', behavior: 'smooth' })`);
    await p.diam(2.8);
    p.tanda('bahasa');
    await p.gulir(560, 2);
    await p.diam(2);
    await p.gulir(560, 2);
    await p.diam(1.6);
    p.tanda('akhir');
  },
};

/** Video Call dijawab dengan suara (hanya Mode Dewasa). Suara yang terdengar (`ucap-*`) dari buat-ucapan.mjs. */
const dewasa = {
  async suara(p, f) {
    await p.lompati(() => bukaHub(p));
    p.tanda('mulai');
    await p.lompati(async () => { await klik(p, TEMAN); await klik(p, TOPIK); await tersambung(p); });
    f.panggung = await p.jalankan(`(() => { const r = document.querySelector('.telepon__panggung').getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height }; })()`);
    p.tanda('sambung');
    await p.diam(2);
    for (const [n, ucapan] of [[1, '你好'], [2, '我是安迪']]) {
      await p.jalankan(`window.__ucapan = ${JSON.stringify(ucapan)}`);
      p.tanda(`siap${n}`);
      await p.diam(0.7);
      await p.ketuk(`document.querySelector('.tombol-mik')`);
      await p.tunggu('mendengar', `document.querySelector('.telepon__sementara')?.textContent.startsWith('Mendengarkan')`);
      p.suara(`ucap-anak${n}`, -0.2);
      await p.tunggu('jawaban', `!!document.querySelector('.telepon__jawabanmu')?.textContent.includes('${ucapan}')`, 30000);
      p.tanda(`terkirim${n}`);
      p.suara('correct');
      p.suara(`ucap-teman${n}`, 0.9);
      await p.tunggu('giliran', BANTUAN, 40000);
      await p.diam(3.4);
    }
    p.tanda('akhir');
  },
};

async function sesi(folder, hasil, { masuk = true, mode, klip }) {
  const chrome = await bukaChrome(HP);
  try {
    await sesiUji(chrome, { masuk });
    await chrome.kirim('Page.addScriptToEvaluateOnNewDocument', { source: TAMPILAN.replace('"en"', '"id"') });
    await chrome.kirim('Page.addScriptToEvaluateOnNewDocument', { source: PENGENAL_TIRUAN });
    await chrome.kirim('Page.addScriptToEvaluateOnNewDocument', { source: `addEventListener('beforeinstallprompt', (e) => e.stopImmediatePropagation(), true)` });
    await chrome.kirim('Page.navigate', { url: process.env.SITUS ?? SITUS });
    await tunggu('halaman', () => chrome.jalankan(`!!document.querySelector('button')`), 40000);
    await tidur(1500);
    const p = buatPerekam(chrome, folder, { jedaKetuk: 0.7 });
    const simpan = async (nama, aksi) => {
      const f = {};
      hasil[nama] = { ...await p.rekam(nama, () => aksi(p, f)), ...f };
    };
    if (mode) {
      await chrome.jalankan(`document.head.insertAdjacentHTML('beforeend', '<style>*:focus, *:focus-visible { outline: none !important; }</style>')`);
      await simpan(mode === 'Tanpa mikrofon' ? 'mode' : 'mode_mik', async (q) => {
        q.tanda('mulai');
        await q.diam(2.4);
        await q.ketuk(tombolAwal(mode));
        await q.tunggu('peta', PETA, 40000);
        await q.diam(1.2);
        q.tanda('akhir');
      });
      await chrome.jalankan(`document.querySelectorAll('[aria-label="Tutup ajakan tes penempatan"], .ajak-pasang [aria-label="Tutup petunjuk pasang"]').forEach((b) => b.click())`);
      await tidur(800);
    }
    for (const [nama, aksi] of Object.entries(klip)) await simpan(nama, aksi);
  } finally {
    await chrome.tutup();
  }
}

export async function rekamCerita(folder, hanya = []) {
  fs.mkdirSync(folder, { recursive: true });
  const berkas = path.join(folder, 'klip-cerita.json');
  const hasil = fs.existsSync(berkas) ? JSON.parse(fs.readFileSync(berkas, 'utf8')) : {};
  const masuk = {
    async masuk(p) { p.tanda('mulai'); await p.diam(4); p.tanda('akhir'); },
  };
  const daftar = { masuk: { masuk: false, klip: masuk }, anak: { mode: 'Tanpa mikrofon', klip: anak }, dewasa: { mode: 'Dengan mikrofon', klip: dewasa } };
  for (const [nama, atur] of Object.entries(daftar)) {
    if (hanya.length && !hanya.includes(nama)) continue;
    console.log(`sesi ${nama}`);
    await sesi(folder, hasil, atur);
    fs.writeFileSync(berkas, JSON.stringify(hasil));
  }
  return hasil;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  await rekamCerita(path.resolve(process.argv[2]), process.argv.slice(3));
  process.exit(0);
}
