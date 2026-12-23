// Rekaman untuk seri konten (satu fitur dan satu bahasa per video): layar ASLI situs, tampilan berbahasa Inggris,
// sesi akun tiruan dengan server akun diblokir. Hasil: <folder>/klip-seri.json. Tiap klip menyimpan `fokus`
// (titik tengah bagian yang sedang penting, piksel layar HP) supaya kamera video bisa diarahkan ke sana.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { bukaChrome, tidur, tunggu } from './chrome.mjs';
import { sesiUji } from './sesi-uji.mjs';
import { SITUS, buatPerekam, goresanAksara, tombol, tombolAwal } from './rekam.mjs';
import { TAMPILAN, bukaAksara, goresanKana, pilihBahasa } from './rekam-anak.mjs';
import { PENGENAL_TIRUAN } from './rekam-callwrite.mjs';

const PROYEK = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const HP = { lebar: 390, tinggi: 844, skala: 3, hp: true };
const HP_PENDEK = { ...HP, tinggi: 600 };
const PETA = `!!document.querySelector('[data-pelajaran]')`;
const BANTUAN = `!!${tombolAwal('Help')}`;
const PAKAI = `document.querySelector('.telepon__contoh button.btn')`;
const BERKAS = { zh: 'course.json', en: 'course_en.json', ja: 'course_ja.json' };
const SOAL = Object.fromEntries(Object.entries(BERKAS).map(([k, f]) => [k, JSON.parse(fs.readFileSync(path.join(PROYEK, 'public/data', f), 'utf8'))
  .sections.flatMap((s) => s.units).flatMap((u) => u.lessons).flatMap((l) => l.exercises.map((e) => ({ ...e, pelajaran: l.id })))]));
/** Pasangan aksara dan arti di materi, untuk soal kosakata tes penempatan yang tidak tertulis sebagai soal. */
const ARTI = [];
(function kumpul(x) { if (!x || typeof x !== 'object') return; if (typeof x.hz === 'string' && typeof x.id === 'string') ARTI.push([x.hz, x.id]); Object.values(x).forEach(kumpul); })(JSON.parse(fs.readFileSync(path.join(PROYEK, 'public/data/course.json'), 'utf8')));
const TEMAN = { zh: 'Xiongxiong', en: 'Bamboo', ja: 'Momo' };

const klik = async (p, e, jeda = 0.5) => { await p.tunggu(`elemen ${e}`, `!!(${e})`); await p.jalankan(`(${e}).click()`); await tidur(jeda * 1000); };
const fokus = async (p, f, nama, e) => {
  f[nama] = await p.jalankan(`(() => { const x = ${e}; if (!x) return null; const r = x.getBoundingClientRect(); return Math.round(r.top + r.height / 2); })()`);
};
const atas = (p) => p.jalankan(`scrollTo(0, 0); document.querySelectorAll('*').forEach((e) => { if (e.scrollTop) e.scrollTop = 0; })`);

const sudah = new Set();

/** Menjawab satu soal yang sedang tampil. `salah` memilih jawaban keliru. Mengembalikan false bila soal sudah habis. */
async function jawab(p, kode, { salah = false, tanda, diam = 0.15 } = {}) {
  await tidur(200);
  const s = await p.jalankan(`(() => ({
    soal: !!document.querySelector('.soal'), pasang: !!document.querySelector('.pasang'), susun: !!document.querySelector('.susun__bank'),
    ketik: !!document.querySelector('.soal input'), opsi: [...document.querySelectorAll('.opsi-daftar .opsi__teks')].map((b) => b.textContent.trim()),
    isi: document.querySelector('.soal')?.textContent ?? '', id: decodeURIComponent(location.hash.split('/')[2] ?? ''),
    lanjut: !!${tombol('Next')},
  }))()`);
  if (!s.soal) return false;
  const bersih = (t) => String(t).replaceAll('*', '');
  if (s.lanjut) { await p.ketuk(tombol('Next'), { cepat: true }); return true; }
  const cari = (syarat) => {
    const semua = SOAL[kode].filter(syarat);
    const sini = semua.filter((e) => e.pelajaran === s.id);
    const asal = sini.length ? sini : semua;
    const belum = asal.filter((x) => !sudah.has(x));
    const calon = belum.length ? belum : asal;
    const e = calon.find((x) => x.question && s.isi.includes(bersih(x.question))) ?? calon[0];
    if (!e) throw new Error(`Soal tidak ada di materi: ${s.isi.slice(0, 80)}`);
    sudah.add(e);
    return e;
  };
  if (s.pasang) {
    for (const [a, b] of cari((e) => e.type === 'match' && e.pairs.every(([x]) => s.isi.includes(x))).pairs) {
      for (const [k, t] of [[1, a], [2, b]]) await p.ketuk(`[...document.querySelectorAll('.pasang__kolom:nth-child(${k}) button')].find((x) => x.textContent.trim() === ${JSON.stringify(t)})`, { cepat: true });
      p.suara('match');
    }
    await p.diam(diam);
    await p.ketuk(tombol('Next'), { cepat: true });
    return true;
  }
  if (s.susun) {
    const bank = await p.jalankan(`[...document.querySelectorAll('.susun__bank button')].map((b) => b.textContent.trim())`);
    for (const k of cari((e) => e.type === 'build' && e.answer.every((x) => bank.includes(x))).answer) {
      await p.ketuk(`[...document.querySelectorAll('.susun__bank button')].find((b) => !b.disabled && b.textContent.trim() === ${JSON.stringify(k)})`, { cepat: true });
    }
  } else if (s.ketik) {
    await p.ketik('.soal input', cari((e) => e.type === 'write' && s.isi.includes(bersih(e.question))).answer[0]);
  } else if (s.opsi.length) {
    let pilih;
    try {
      const e = cari((x) => x.options && x.options.length === s.opsi.length && x.options.every((o) => s.opsi.includes(bersih(o))));
      pilih = bersih(e.options[salah ? 1 : 0]);
    } catch (galat) {
      pilih = s.opsi.find((o) => ARTI.some(([hz, arti]) => o.startsWith(hz) && s.isi.includes(arti))) ?? s.opsi[0];
    }
    await p.ketuk(`[...document.querySelectorAll('.opsi-daftar button')].find((b) => b.querySelector('.opsi__teks').textContent.trim() === ${JSON.stringify(pilih)})`);
  } else {
    if (await p.jalankan(`!!${tombol("I can't speak now")}`)) { await p.ketuk(tombol("I can't speak now"), { cepat: true }); return true; }
    throw new Error(`Soal tanpa cara jawab: ${s.isi.slice(0, 80)}`);
  }
  await p.ketuk(tombol('Check'));
  p.suara(salah ? 'wrong' : 'correct');
  if (tanda) p.tanda(tanda);
  await p.diam(diam);
  await p.ketuk(tombol('Next'), { cepat: true });
  return true;
}
/** Menamatkan sisa soal (dipakai di dalam `lompati`). */
async function habiskan(p, kode) {
  for (let i = 0; i < 90; i += 1) if (!await jawab(p, kode)) return;
  throw new Error('soal tidak habis');
}
const bukaPelajaran = async (p) => {
  sudah.clear();
  await klik(p, `document.querySelector('[data-pelajaran]')`, 0.8);
  await klik(p, `${tombol('Start')} ?? ${tombol('Do it again')}`);
  await p.tunggu('soal', `!!document.querySelector('.soal')`);
};
const keluarPelajaran = async (p) => {
  await klik(p, `document.querySelector('[aria-label="Close lesson"]')`);
  await p.jalankan(`[...document.querySelectorAll('[role=alertdialog] button')].find((b) => b.textContent.trim() === 'Leave')?.click()`);
  await p.tunggu('peta', PETA);
};

/** Peta dan pelajaran sebuah bahasa. */
const belajar = (kode) => ({
  async [`peta_${kode}`](p, f) {
    await p.lompati(async () => { await pilihBahasa(p, kode); });
    p.tanda('mulai');
    f.atas = 420;
    await p.diam(0.8);
    await p.gulir(520, 2.4);
    await p.diam(0.6);
    p.tanda('akhir');
  },
});
/** Menjawab soal pelajaran pertama sebuah bahasa. */
const soal = (kode) => ({
  async [`soal_${kode}`](p, f) {
    await p.lompati(async () => {
      await pilihBahasa(p, kode);
      await bukaPelajaran(p);
      for (let i = 0; i < 20 && !await p.jalankan(`!!document.querySelector('.opsi-daftar')`); i += 1) await jawab(p, kode);
    });
    p.tanda('mulai');
    await p.diam(0.6);
    await jawab(p, kode, { tanda: 'benar', diam: 1.2 });
    for (let i = 0; i < 2; i += 1) await jawab(p, kode, { diam: 0.8 });
    p.tanda('lanjut');
    await p.lompati(() => habiskan(p, kode));
    f.hasil = 330;
    p.tanda('hasil');
    await p.diam(2);
    p.tanda('akhir');
    await p.lompati(async () => { await klik(p, tombol('Next'), 0.8); await p.tunggu('peta', PETA); });
  },
});

/** Kamus sebuah bahasa. */
const kamus = (kode, kata) => ({
  async [`kamus_${kode}`](p, f) {
    await p.lompati(async () => {
      await pilihBahasa(p, kode);
      await p.pergi('#/kamus');
      await p.tunggu('kolom', `!!document.querySelector('input')`);
      await tidur(1200);
    });
    await fokus(p, f, 'cari', `document.querySelector('input')`);
    p.tanda('mulai');
    await p.diam(0.5);
    await p.ketik('input', kata);
    await p.lompati(() => tidur(2000));
    await p.diam(0.8);
    p.tanda('hasil');
    await p.diam(1.2);
    if (kode === 'zh') {
      await p.ketuk(`document.querySelector('a[href*="#/kamus/kata/"]')`);
      await p.tunggu('kata', `location.hash.includes('/kamus/kata/')`);
      await p.diam(1);
      p.tanda('detail');
      await fokus(p, f, 'simpan', tombol('Save to flashcards'));
      await p.ketuk(tombol('Save to flashcards'));
      await p.diam(1);
    } else {
      await p.gulir(260, 1.6);
    }
    await p.diam(0.6);
    p.tanda('akhir');
  },
});

/** Latihan menulis sebuah aksara: melihat urutan goresan, lalu menjiplak. */
const tulis = (kode, ch, garis) => ({
  async [`tulis_${kode}`](p, f) {
    await p.lompati(async () => { await pilihBahasa(p, kode); await bukaAksara(p, ch); });
    await fokus(p, f, 'lihat', `document.querySelector('.animasi')`);
    p.tanda('lihat');
    await p.diam(3);
    p.tanda('jiplak');
    await p.ketuk(tombol('Trace'));
    await p.tunggu('papan', `!!document.querySelector('.papan__kisi')`);
    await p.jalankan('scrollTo(0, 0)');
    await p.diam(0.6);
    await fokus(p, f, 'papan', `document.querySelector('.papan__kisi')`);
    p.tanda('gores');
    for (const g of await garis(p, ch)) { await p.gores(g, 22); await tidur(180); }
    p.suara('correct');
    p.tanda('selesai');
    await p.diam(1.6);
    p.tanda('akhir');
  },
});

async function tersambung(p) {
  await p.tunggu('giliranmu', BANTUAN, 40000);
  await klik(p, tombol('Meaning'), 0.6);
}
async function bukaHub(p, kode) {
  await pilihBahasa(p, kode);
  await p.pergi('#/panggilan');
  await p.tunggu('hub', `!!document.querySelector('.kartu-tokoh')`);
  await p.jalankan('scrollTo(0, 0)');
}
const kartuTeman = (kode) => `[...document.querySelectorAll('.kartu-tokoh')].find((e) => e.textContent.includes('${TEMAN[kode]}')).closest('button')`;
const TOPIK = `(document.querySelector('.baris-topik button') ?? document.querySelector('.baris-topik').closest('button') ?? document.querySelector('.baris-topik'))`;

/** Video Call Mode Anak: memilih teman, lalu menjawab dengan tombol Help. */
const telepon = (kode) => ({
  async [`telepon_${kode}`](p, f) {
    await p.lompati(() => bukaHub(p, kode));
    await p.jalankan(`scrollTo(0, (${kartuTeman(kode)}).getBoundingClientRect().top - 260)`);
    await fokus(p, f, 'hub', kartuTeman(kode));
    p.tanda('mulai');
    await p.diam(0.6);
    await p.ketuk(kartuTeman(kode));
    await p.diam(0.6);
    p.tanda('dipilih');
    await p.lompati(async () => { await klik(p, TOPIK); await tersambung(p); });
    p.tanda('sambung');
    await p.diam(1.6);
    p.tanda('bantuan');
    await p.ketuk(tombolAwal('Help'));
    await p.diam(1.4);
    await p.ketuk(PAKAI);
    p.tanda('kirim');
    await p.tunggu('balasan', BANTUAN, 40000);
    p.suara('correct');
    await p.diam(2.2);
    p.tanda('akhir');
  },
});

const buku = {
  async buku(p, f) {
    await p.lompati(async () => {
      await pilihBahasa(p, 'zh');
      await bukaPelajaran(p);
      for (let i = 0; i < 20 && !await p.jalankan(`!!document.querySelector('.opsi-daftar')`); i += 1) await jawab(p, 'zh');
    });
    await fokus(p, f, 'soal', `document.querySelector('.opsi-daftar')`);
    p.tanda('mulai');
    await jawab(p, 'zh', { salah: true, tanda: 'salah', diam: 1.2 });
    await p.lompati(async () => {
      await habiskan(p, 'zh');
      await klik(p, tombol('Next'), 0.8);
      await p.pergi('#/buku');
      await p.tunggu('buku', `!!${tombol('Practice')}`);
    });
    await fokus(p, f, 'buku', tombol('Practice'));
    p.tanda('buku');
    await p.diam(1.6);
    sudah.clear();
    await p.ketuk(tombol('Practice'));
    await p.tunggu('soal', `!!document.querySelector('.soal')`);
    await p.diam(0.5);
    p.tanda('latihan');
    await jawab(p, 'zh', { tanda: 'benar', diam: 1.4 });
    p.tanda('akhir');
    await p.lompati(async () => { await habiskan(p, 'zh'); await p.jalankan(`${tombol('Next')}?.click()`); await tidur(600); });
  },
};

const bersama = {
  async kartu(p, f) {
    await p.lompati(async () => {
      await pilihBahasa(p, 'zh');
      for (const kata of ['xiexie', 'pengyou']) {
        await p.pergi('#/kamus'); await tidur(700);
        await p.ketik('input', kata); await tidur(2200);
        await klik(p, `document.querySelector('a[href*="#/kamus/kata/"]')`, 1.2);
        await p.jalankan(`${tombol('Save to flashcards')}?.click()`); await tidur(400);
      }
      await p.pergi('#/kartu');
      await p.tunggu('kartu', `!!${tombol('Start review')}`);
    });
    f.daftar = 380;
    p.tanda('mulai');
    await p.diam(1.2);
    await p.ketuk(tombol('Start review'));
    await p.tunggu('depan', `!!${tombol('Show answer')}`);
    await p.diam(0.9);
    p.tanda('depan');
    await fokus(p, f, 'jawab', tombol('Show answer'));
    await p.ketuk(tombol('Show answer'));
    await p.diam(1.4);
    await p.ketuk(tombol('Got it'));
    p.suara('correct');
    await p.diam(1.2);
    p.tanda('akhir');
    await p.lompati(async () => { await p.pergi('#/peta'); await p.tunggu('peta', PETA); });
  },
  async tes(p, f) {
    await p.lompati(async () => {
      await pilihBahasa(p, 'zh');
      await p.pergi('#/tes-penempatan');
      await p.tunggu('tes', `!!${tombol('Start test')}`);
    });
    f.awal = 420;
    p.tanda('mulai');
    await p.diam(1.2);
    await p.ketuk(tombol('Start test'));
    await p.tunggu('soal', `!!document.querySelector('.soal')`);
    await p.diam(0.5);
    p.tanda('soal');
    await fokus(p, f, 'soal', `document.querySelector('.opsi-daftar') ?? document.querySelector('.soal')`);
    for (let i = 0; i < 2; i += 1) await jawab(p, 'zh', { diam: 0.8 });
    p.tanda('lanjut');
    await p.lompati(() => habiskan(p, 'zh'));
    f.hasil = 400;
    p.tanda('hasil');
    await p.diam(2.2);
    p.tanda('akhir');
    await p.lompati(async () => { await p.jalankan(`${tombol('Stay where I am')}?.click()`); await tidur(600); await p.pergi('#/peta'); await p.tunggu('peta', PETA); });
  },
};

/** Mode Dewasa: menjawab panggilan dengan suara (mesin pengenal suara browser ditiru, seperti video versi 4). */
const mik = {
  async mik(p, f) {
    await p.lompati(async () => {
      await bukaHub(p, 'zh');
      await klik(p, kartuTeman('zh'));
      await klik(p, TOPIK);
      await tersambung(p);
      await klik(p, tombolAwal('Help'));
      const ucap = await p.jalankan(`document.querySelector('.telepon__contoh .hanzi').textContent`);
      await p.jalankan(`window.__ucapan = ${JSON.stringify(ucap)}`);
      await klik(p, tombolAwal('Help'), 0.3);
    });
    await fokus(p, f, 'mik', `document.querySelector('.tombol-mik')`);
    p.tanda('mulai');
    await p.diam(1);
    await p.ketuk(`document.querySelector('.tombol-mik')`);
    await p.tunggu('mendengar', `document.querySelector('.telepon__sementara')?.textContent.startsWith('Listening')`);
    p.tanda('dengar');
    await p.tunggu('jawaban', `!!document.querySelector('.telepon__jawabanmu')`, 30000);
    p.tanda('terkirim');
    p.suara('correct');
    await p.tunggu('giliran', BANTUAN, 40000);
    await p.diam(2);
    p.tanda('akhir');
  },
};

/** Tiap sesi berprofil Chrome baru; klip di dalamnya berurutan karena keadaan aplikasi terbawa. */
const SESI = {
  zh: { mode: 'Kid', ukuran: HP, klip: { ...belajar('zh'), ...kamus('zh', 'nihao'), ...tulis('zh', '好', goresanAksara) } },
  en: { mode: 'Kid', ukuran: HP, klip: { ...belajar('en'), ...kamus('en', 'friend') } },
  ja: { mode: 'Kid', ukuran: HP, klip: { ...belajar('ja'), ...kamus('ja', 'neko'), ...tulis('ja', 'あ', goresanKana) } },
  soal: { mode: 'Kid', ukuran: HP_PENDEK, klip: { ...soal('zh'), ...soal('en'), ...soal('ja'), ...buku } },
  bersama: { mode: 'Kid', ukuran: HP, klip: bersama },
  telepon: { mode: 'Kid', ukuran: HP_PENDEK, klip: { ...telepon('zh'), ...telepon('en'), ...telepon('ja') } },
  mik: { mode: 'Grown-up', ukuran: HP_PENDEK, klip: mik },
};

export async function rekamSeri(folder, hanya = []) {
  fs.mkdirSync(folder, { recursive: true });
  const berkas = path.join(folder, 'klip-seri.json');
  const hasil = fs.existsSync(berkas) ? JSON.parse(fs.readFileSync(berkas, 'utf8')) : {};
  for (const [nama, sesi] of Object.entries(SESI)) {
    if (hanya.length && !hanya.includes(nama)) continue;
    console.log(`sesi ${nama}`);
    const chrome = await bukaChrome(sesi.ukuran);
    try {
      await sesiUji(chrome);
      await chrome.kirim('Page.addScriptToEvaluateOnNewDocument', { source: TAMPILAN });
      await chrome.kirim('Page.addScriptToEvaluateOnNewDocument', { source: PENGENAL_TIRUAN });
      // Ajakan pasang dan tes penempatan ditutup dari awal supaya tidak menutupi layar yang direkam.
      await chrome.kirim('Page.addScriptToEvaluateOnNewDocument', { source: `addEventListener('beforeinstallprompt', (e) => e.stopImmediatePropagation(), true)` });
      await chrome.kirim('Page.navigate', { url: SITUS });
      await tunggu('pilih mode', () => chrome.jalankan(`!!${tombolAwal(sesi.mode)}`), 40000);
      await chrome.jalankan(`(${tombolAwal(sesi.mode)}).click()`);
      await tunggu('peta', () => chrome.jalankan(PETA), 40000);
      await chrome.jalankan(`document.head.insertAdjacentHTML('beforeend', '<style>*:focus, *:focus-visible { outline: none !important; }</style>')`);
      await chrome.jalankan(`document.querySelectorAll('[aria-label="Close the placement test tip"], .ajak-pasang [aria-label="Close"]').forEach((b) => b.click())`);
      await tidur(800);
      const p = buatPerekam(chrome, folder, { jedaKetuk: 0.6 });
      for (const [klip, aksi] of Object.entries(sesi.klip)) {
        const fokusKlip = {};
        const k = await p.rekam(klip, () => aksi(p, fokusKlip));
        hasil[klip] = { ...k, fokus: fokusKlip, ukuran: { lebar: sesi.ukuran.lebar, tinggi: sesi.ukuran.tinggi } };
        fs.writeFileSync(berkas, JSON.stringify(hasil));
      }
    } finally {
      await chrome.tutup();
    }
  }
  return hasil;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [folder, ...hanya] = process.argv.slice(2);
  await rekamSeri(path.resolve(folder), hanya);
  process.exit(0);
}
