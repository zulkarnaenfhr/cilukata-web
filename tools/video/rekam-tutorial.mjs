// Rekaman untuk video tutorial: layar ASLI situs pada ukuran HP (390x844, skala 3), satu klip per bagian tutorial.
// Profil Chrome sementara dan baru, jadi tidak ada data pribadi (nama bawaan aplikasi). Hasil: <folder>/klip.json.
// Satu-satunya yang ditiru adalah mesin pengenal suara browser (Chrome tanpa tampilan tidak punya mikrofon):
// layarnya tetap layar aplikasi, dan tidak ada suara yang dikirim ke mana pun.
//
// Pemakaian:  node --experimental-websocket tools/video/rekam-tutorial.mjs <folder-sementara>
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { bukaChrome, tidur, tunggu } from './chrome.mjs';
import { KLIP, SITUS, bacaSoal, buatPerekam, goresanAksara, satuSoal, sudah, tab, tombol, tombolAwal } from './rekam.mjs';

const PROYEK = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const UKURAN = { lebar: 390, tinggi: 844, skala: 3, hp: true };
/** Lama tombol disorot sebelum diketuk (detik). */
const JEDA_KETUK = 1.1;
const UA_IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1';

/** Mesin pengenal suara tiruan: menyala, mulai mendengar, lalu "mendengar" isi `window.__ucapan`. */
const PENGENAL_TIRUAN = `(() => {
  class Pengenal {
    start() {
      const nanti = (md, fn) => this.jadwal.push(setTimeout(fn, md));
      this.jadwal = [];
      nanti(1500, () => this.onstart?.());
      nanti(2200, () => this.onaudiostart?.());
      nanti(4800, () => this.onresult?.({ results: [[{ transcript: window.__ucapan ?? '' }]] }));
    }
    stop() { this.abort(); setTimeout(() => this.onend?.(), 80); }
    abort() { (this.jadwal ?? []).forEach(clearTimeout); }
  }
  window.SpeechRecognition = Pengenal;
  window.webkitSpeechRecognition = Pengenal;
})()`;

const zh = bacaSoal('course.json')[0];
const HUB = `!!document.querySelector('.kartu-tokoh')`;
const BANTUAN = `!!${tombolAwal('Bantuan')}`;
const TOPIK = `(document.querySelector('.baris-topik button') ?? document.querySelector('.baris-topik').closest('button') ?? document.querySelector('.baris-topik'))`;
/** Kartu tokoh Momo si panda, atau tokoh pertama. */
const TOKOH = `(() => { const k = [...document.querySelectorAll('.kartu-tokoh')];
  const pilih = k.find((e) => e.textContent.includes('Momo')) ?? k[0]; return pilih.closest('button') ?? pilih; })()`;
const OPSI = (teks) => `[...document.querySelectorAll('.opsi-daftar button')].find((b) => b.querySelector('.opsi__teks').textContent.trim() === ${JSON.stringify(teks)})`;
const BAHASA = (urutan) => `document.querySelectorAll('.bahasa button')[${urutan}]`;

/** Klik tanpa direkam (dipakai di dalam `lompati`). */
const klik = async (p, ekspresi) => {
  await p.tunggu(`elemen ${ekspresi}`, `!!(${ekspresi})`);
  await p.jalankan(`(${ekspresi}).click()`);
  await tidur(500);
};

/** Ke peta lalu pindah bahasa (0 Mandarin, 1 Inggris, 2 Jepang), tanpa direkam. */
async function pilihBahasa(p, urutan) {
  await p.pergi('#/peta');
  await klik(p, BAHASA(urutan));
  await tidur(1000);
  await p.tunggu('peta', `!!document.querySelector('[data-pelajaran]')`);
  await p.gulir(-20000, 0.1);
}

/** Menggulir sampai elemen berada `dariAtas` piksel dari atas layar. */
async function gulirKe(p, ekspresi, dariAtas, detik = 1.2) {
  await p.tunggu(`elemen ${ekspresi}`, `!!(${ekspresi})`);
  await p.gulir(await p.jalankan(`(${ekspresi}).getBoundingClientRect().top - ${dariAtas}`), detik);
}

/** Contoh jawaban pertama di panggilan yang sedang berjalan: kalimat dan cara bacanya. Tidak direkam. */
async function contohJawaban(p) {
  let contoh;
  await p.lompati(async () => {
    await klik(p, tombolAwal('Bantuan'));
    contoh = await p.jalankan(`(() => { const li = document.querySelector('.telepon__contoh');
      const kecil = [...li.querySelectorAll('.teks-kedua')];
      const hz = li.querySelector('.hanzi').cloneNode(true); hz.querySelectorAll('rt, rp').forEach((e) => e.remove());
      return { hz: hz.textContent, py: kecil.length > 1 ? kecil[0].textContent : '' }; })()`);
    await klik(p, tombolAwal('Bantuan'));
  });
  return contoh;
}

/** Cara baca menjadi ketikan biasa: tanpa nada, tanpa tanda baca, huruf kecil. */
const ketikan = (bacaan) => bacaan.normalize('NFD').replace(/\p{M}/gu, '').replace(/[^\p{L}\p{N}' ]+/gu, ' ').replace(/\s+/g, ' ').trim().toLowerCase();

/** Membuka tab Video Call (bila perlu), memilih teman dan topik, lalu menunggu giliran pelajar. */
async function mulaiPanggilan(p, { viaTab = false } = {}) {
  if (viaTab) {
    p.tanda('hub');
    await p.diam(0.6);
    await p.ketuk(tab('Video Call'));
  }
  await p.tunggu('hub', HUB);
  await p.diam(1.5);
  p.tanda('tokoh');
  await p.diam(0.4);
  await p.ketuk(TOKOH);
  await p.diam(1);
  p.tanda('topik');
  await p.diam(0.4);
  await p.ketuk(TOPIK);
  await p.tunggu('dering', `!!document.querySelector('.telepon__dering')`);
  p.tanda('dering');
  await p.tunggu('giliranmu', BANTUAN, 40000);
  p.tanda('giliran');
}

/** Titik goresan kana dalam piksel layar. */
async function goresanKana(p, ch) {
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

/** Klip sesi utama (Mode Anak); urutannya penting karena keadaan aplikasi terbawa. */
const DAFTAR = {
  async mode(p) {
    p.tanda('layar');
    await p.diam(5);
    p.tanda('pilih');
    await p.diam(0.5);
    await p.ketuk(tombolAwal('Anak'));
    await p.tunggu('peta', `!!document.querySelector('[data-pelajaran]')`);
    await p.diam(3);
  },

  async bahasa(p) {
    p.tanda('inggris');
    await p.diam(1.2);
    await p.ketuk(BAHASA(1));
    await p.diam(3);
    p.tanda('jepang');
    await p.diam(0.4);
    await p.ketuk(BAHASA(2));
    await p.diam(3.2);
    p.tanda('mandarin');
    await p.diam(0.6);
    await p.ketuk(BAHASA(0));
    await p.diam(2.5);
  },

  // Satu pelajaran Mandarin penuh, dengan satu jawaban yang sengaja salah.
  async pelajaran(p) {
    await p.lompati(async () => { await p.gulir(-20000, 0.1); sudah.clear(); });
    p.tanda('peta');
    await p.diam(1.8);
    await p.ketuk(`document.querySelector('[data-pelajaran]')`);
    await p.diam(1.2);
    p.tanda('mulai');
    await p.diam(1);
    await p.ketuk(tombol('Mulai'));
    await p.tunggu('soal', `!!document.querySelector('.soal')`);
    p.tanda('materi');
    await p.diam(3);
    await p.ketuk(tombol('Lanjut'));
    await p.diam(1.5);
    await p.ketuk(tombol('Lanjut'));
    await p.tunggu('soal dengar', `!!document.querySelector('.dengar')`);
    p.tanda('dengar');
    await satuSoal(p, zh, { diamSoal: 2, diamUmpan: 2 });
    p.tanda('salah');
    await p.diam(1);
    const soal = zh.exercises[3]; // soal dengar kedua: opsi pertama benar, kedua salah
    await p.ketuk(OPSI(soal.options[1]));
    await p.diam(0.3);
    await p.ketuk(tombol('Periksa'));
    p.suara('wrong');
    await p.diam(3.5);
    await p.ketuk(tombol('Lanjut'));
    await p.lompati(async () => {
      for (let i = 0; i < 20; i += 1) {
        if (await p.jalankan(`!!document.querySelector('.pasang')`)) break;
        await satuSoal(p, zh, { diamSoal: 0.1, diamUmpan: 0.1 });
      }
    });
    p.tanda('pasang');
    await satuSoal(p, zh, { diamSoal: 1.2 });
    await p.lompati(async () => {
      for (let i = 0; i < 12; i += 1) {
        if (await p.jalankan(`!document.querySelector('.soal')`)) break;
        const opsi = await p.jalankan(`!!document.querySelector('.opsi-daftar')`);
        await satuSoal(p, zh, { diamSoal: 0.1, diamUmpan: 0.1 });
        if (opsi) await tidur(300);
      }
    });
    p.tanda('hasil');
    p.suara('complete', 0.2);
    await p.diam(4.5);
    await p.ketuk(tombol('Lanjut'));
    await p.tunggu('peta', `!!document.querySelector('[data-pelajaran]')`);
    await p.diam(0.8);
  },

  // Buku kesalahan (soal yang tadi salah) lalu ulangan kosakata.
  async ulang(p) {
    await p.lompati(() => p.pergi('#/peta'));
    p.tanda('buku');
    await p.diam(1.5);
    await p.ketuk(`document.querySelector('.main-bar__buku')`);
    await p.tunggu('buku', `!!document.querySelector('.buku__baris')`);
    await p.diam(3);
    p.tanda('latihan');
    await p.diam(0.8);
    await p.ketuk(tombol('Latihan'));
    await p.tunggu('soal', `!!document.querySelector('.opsi-daftar')`);
    await p.diam(1.5);
    await p.ketuk(OPSI(zh.exercises[3].options[0]));
    await p.ketuk(tombol('Periksa'));
    p.suara('correct');
    await p.diam(2);
    await p.lompati(async () => {
      // Latihan diselesaikan dulu; meninggalkannya di tengah jalan memunculkan pertanyaan "Keluar dulu?".
      await klik(p, tombol('Lanjut'));
      await klik(p, tombol('Lanjut'));
    });
    await p.lompati(async () => { await p.pergi('#/peta'); await p.tunggu('tombol ulangan', `!!${tombolAwal('Ulangan kosakata')}`); });
    p.tanda('ulangan');
    await p.diam(1.5);
    await p.ketuk(tombolAwal('Ulangan kosakata'));
    await p.tunggu('kartu', `!!document.querySelector('.ulang')`);
    await p.diam(2.2);
    p.tanda('kartu');
    await p.diam(0.5);
    await p.ketuk(tombol('Tampilkan jawaban'));
    await p.diam(2.5);
    await p.ketuk(tombol('Ingat'));
    await p.diam(1.5);
    await p.lompati(() => p.pergi('#/peta'));
  },

  kamus: KLIP.kamus,

  async menulis(p) {
    // Data goresan dimuat sekali di luar rekaman supaya layar "lagi disiapkan" tidak masuk video.
    await p.lompati(async () => {
      await p.pergi('#/menulis/huruf/%E5%A4%A7');
      await p.tunggu('animasi', `!!document.querySelector('.animasi')`, 30000);
      await p.pergi('#/peta');
    });
    p.tanda('daftar');
    await p.diam(0.8);
    await p.ketuk(tab('Menulis'));
    await p.tunggu('daftar', `!!document.querySelector('a.tulis__huruf')`, 30000);
    await p.diam(2);
    const kotak = `([...document.querySelectorAll('a.tulis__huruf')].find((a) => a.textContent === '大') ?? document.querySelector('a.tulis__huruf'))`;
    const ch = await p.jalankan(`${kotak}.textContent`);
    await p.ketuk(kotak);
    await p.tunggu('animasi', `!!document.querySelector('.animasi')`, 30000);
    await p.jalankan(`scrollTo(0, 0)`);
    p.tanda('lihat');
    await p.diam(4.5);
    p.tanda('jiplak');
    await tulis(p, 'Jiplak', goresanAksara, ch);
    p.tanda('ingatan');
    await p.diam(0.3);
    await tulis(p, 'Dari ingatan', goresanAksara, ch);
  },

  async kana(p) {
    await p.lompati(async () => {
      await pilihBahasa(p, 2);
      await p.pergi('#/menulis');
      await p.tunggu('daftar kana', `!!document.querySelector('a.tulis__huruf')`, 30000);
      await p.pergi('#/menulis/huruf/%E3%81%82');
      await p.tunggu('animasi kana', `!!document.querySelector('.animasi')`, 30000);
      await p.pergi('#/menulis');
      await p.tunggu('daftar kana', `!!document.querySelector('a.tulis__huruf')`, 30000);
      await p.jalankan(`scrollTo(0, 0)`);
    });
    p.tanda('daftar');
    await p.diam(2);
    await p.ketuk(`([...document.querySelectorAll('a.tulis__huruf')].find((a) => a.textContent === 'あ') ?? document.querySelector('a.tulis__huruf'))`);
    await p.tunggu('animasi', `!!document.querySelector('.animasi')`, 30000);
    await p.jalankan(`scrollTo(0, 0)`);
    await p.diam(3.5);
    p.tanda('jiplak');
    await tulis(p, 'Jiplak', goresanKana, 'あ');
    await p.lompati(() => pilihBahasa(p, 0));
  },

  // Video Call Mandarin di Mode Anak: Bantuan, lalu mengetik pinyin tanpa nada.
  async panggilan(p) {
    await p.lompati(() => p.pergi('#/peta'));
    await mulaiPanggilan(p, { viaTab: true });
    await p.diam(2.5);
    p.tanda('bantuan');
    await p.diam(0.3);
    await p.ketuk(tombolAwal('Bantuan'));
    await p.diam(2.8);
    await p.ketuk(tombol('Pakai'));
    await p.diam(0.8);
    await p.tunggu('giliran berikut', BANTUAN, 40000);
    await p.diam(1);
    const contoh = await contohJawaban(p);
    p.tanda('ketik');
    await p.sorot(`document.querySelector('input.telepon__kolom')`, 1.2);
    await p.ketik('input.telepon__kolom', ketikan(contoh.py));
    await p.diam(1);
    await p.ketuk(tombol('Kirim'));
    p.suara('correct', 0.1);
    await p.diam(0.8);
    await p.tunggu('giliran berikut', BANTUAN, 40000);
    await p.diam(2);
    await p.lompati(() => p.pergi('#/panggilan'));
  },

  // Video Call Jepang: jawaban diketik dengan romaji.
  async panggilanJa(p) {
    await p.lompati(async () => {
      await pilihBahasa(p, 2);
      await p.pergi('#/panggilan');
      await p.tunggu('hub', HUB);
      await klik(p, TOKOH);
      await klik(p, TOPIK);
      await p.tunggu('giliranmu', BANTUAN, 40000);
    });
    const contoh = await contohJawaban(p);
    p.tanda('ketik');
    await p.diam(1.5);
    await p.sorot(`document.querySelector('input.telepon__kolom')`, 1);
    await p.ketik('input.telepon__kolom', ketikan(contoh.py));
    await p.diam(1);
    await p.ketuk(tombol('Kirim'));
    p.suara('correct', 0.1);
    await p.diam(0.8);
    await p.tunggu('giliran berikut', BANTUAN, 40000);
    await p.diam(2);
    await p.lompati(async () => { await p.pergi('#/panggilan'); await pilihBahasa(p, 0); });
  },

  // Pindah ke Mode Dewasa lewat Profil, lalu menjawab dengan mikrofon.
  async mikrofon(p) {
    await p.lompati(async () => {
      await p.pergi('#/profil');
      await p.tunggu('profil', `!!${tombolAwal('Mode Dewasa')}`);
      await gulirKe(p, tombolAwal('Mode Anak'), 330, 0.2);
    });
    p.tanda('mode');
    await p.diam(1);
    await p.ketuk(tombolAwal('Mode Dewasa'));
    await p.tunggu('tanya', `!!${tombol('Ya, pindah')}`);
    await p.diam(3.5);
    await p.ketuk(tombol('Ya, pindah'));
    await p.diam(1.5);
    await p.lompati(async () => {
      await p.pergi('#/panggilan');
      await p.tunggu('hub', HUB);
      await klik(p, TOKOH);
      await klik(p, TOPIK);
      await p.tunggu('giliranmu', BANTUAN, 40000);
    });
    const contoh = await contohJawaban(p);
    await p.jalankan(`window.__ucapan = ${JSON.stringify(contoh.hz)}`);
    p.tanda('mik');
    await p.diam(1.5);
    await p.sorot(`document.querySelector('.telepon__privasi')`, 3);
    await p.ketuk(`document.querySelector('.tombol-mik')`);
    p.tanda('tunggu');
    await p.tunggu('mendengarkan', `document.querySelector('.telepon__sementara')?.textContent.startsWith('Mendengarkan')`);
    p.tanda('dengar');
    await p.tunggu('jawaban terkirim', `!!document.querySelector('.telepon__jawabanmu')`, 30000);
    p.tanda('terkirim');
    await p.diam(3);
    await p.lompati(async () => {
      await p.pergi('#/profil');
      await p.tunggu('profil', `!!${tombolAwal('Mode Anak')}`);
      await klik(p, tombolAwal('Mode Anak'));
      await p.pergi('#/peta');
    });
  },

  // Profil: statistik, cadangan (simpan dan pulihkan), dan pengingat.
  async profil(p) {
    p.tanda('atas');
    await p.diam(0.8);
    await p.ketuk(tab('Profil'));
    await p.tunggu('profil', `!!${tombol('Simpan berkas cadangan')}`);
    await p.jalankan(`scrollTo(0, 0)`);
    await p.diam(3.5);
    p.tanda('simpan');
    await gulirKe(p, tombol('Simpan berkas cadangan'), 330, 1.5);
    await p.diam(1);
    await p.ketuk(tombol('Simpan berkas cadangan'));
    const berkas = await tunggu('berkas cadangan', () => fs.readdirSync(p.unduhan).find((f) => f.endsWith('.json')));
    await p.diam(2.5);
    p.tanda('pulih');
    await p.diam(0.5);
    await p.ketuk(tombol('Pulihkan dari berkas'));
    await p.pilihBerkas('input[type=file]', path.join(p.unduhan, berkas));
    await p.tunggu('tanya', `!!${tombol('Ya, ganti')}`);
    await p.diam(3);
    await p.ketuk(tombol('Ya, ganti'));
    await p.diam(2.5);
    p.tanda('pengingat');
    const saklar = `document.querySelector('[role=switch][aria-label="Pengingat harian"]')`;
    await gulirKe(p, saklar, 300, 1.5);
    await p.diam(1);
    await p.ketuk(saklar);
    await p.diam(4);
  },
};

/** Membuka situs dengan profil baru sampai layar pertama siap. */
async function bukaSitus(chrome, sebelum) {
  if (sebelum) await sebelum();
  await chrome.kirim('Page.navigate', { url: SITUS });
  await tunggu('pilih mode', () => chrome.jalankan(`document.querySelector('h1')?.textContent === 'Siapa yang main?'`), 40000);
  await chrome.jalankan(`navigator.serviceWorker.ready.then(() => true)`);
  // Garis fokus hanya untuk pemakai papan ketik; di HP yang disentuh tidak tampil, jadi disembunyikan di rekaman.
  await chrome.jalankan(`document.head.insertAdjacentHTML('beforeend', '<style>*:focus, *:focus-visible { outline: none !important; }</style>')`);
}

/** Merekam semua klip tutorial. */
export async function rekamTutorial(folder) {
  fs.mkdirSync(folder, { recursive: true });
  const unduhan = path.join(folder, 'unduhan');
  fs.rmSync(unduhan, { recursive: true, force: true });
  fs.mkdirSync(unduhan);
  const berkas = path.join(folder, 'klip.json');
  const hasil = {};

  const rekam = async (chrome, p, nama, aksi) => {
    try {
      hasil[nama] = await p.rekam(nama, () => aksi(p));
    } catch (galat) {
      const { data } = await chrome.kirim('Page.captureScreenshot', { format: 'png' });
      fs.writeFileSync(path.join(folder, `galat-${nama}.png`), Buffer.from(data, 'base64'));
      throw galat;
    }
  };

  let chrome = await bukaChrome(UKURAN);
  try {
    await bukaSitus(chrome, async () => {
      await chrome.kirim('Page.addScriptToEvaluateOnNewDocument', { source: PENGENAL_TIRUAN });
      await chrome.kirim('Browser.setDownloadBehavior', { behavior: 'allow', downloadPath: unduhan });
      await chrome.kirim('Browser.grantPermissions', { origin: new URL(SITUS).origin, permissions: ['notifications'] });
    });
    const p = buatPerekam(chrome, folder, { jedaKetuk: JEDA_KETUK });
    p.unduhan = unduhan;
    p.pilihBerkas = async (pemilih, file) => {
      const { result } = await chrome.kirim('Runtime.evaluate', { expression: `document.querySelector(${JSON.stringify(pemilih)})` });
      await chrome.kirim('DOM.setFileInputFiles', { files: [file], objectId: result.objectId });
    };
    for (const [nama, aksi] of Object.entries(DAFTAR)) await rekam(chrome, p, nama, aksi);
  } finally {
    await chrome.tutup();
  }

  // Petunjuk pasang hanya tampil di iPhone dan iPad, jadi direkam dengan sesi yang mengaku sebagai iPhone.
  chrome = await bukaChrome(UKURAN);
  try {
    await bukaSitus(chrome, async () => {
      await chrome.kirim('Emulation.setUserAgentOverride', { userAgent: UA_IPHONE });
      await chrome.kirim('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
    });
    const p = buatPerekam(chrome, folder, { jedaKetuk: JEDA_KETUK });
    await chrome.jalankan(`${tombolAwal('Anak')}.click()`);
    await p.tunggu('petunjuk pasang', `document.body.textContent.includes('Pasang di layar utama')`);
    await tidur(800);
    await rekam(chrome, p, 'pasang', async () => {
      p.tanda('petunjuk');
      await p.diam(1);
      await p.sorot(`[...document.querySelectorAll('h2, h3, p')].find((e) => e.textContent === 'Pasang di layar utama').closest('[class*=kartu]')`, 5);
    });
  } finally {
    await chrome.tutup();
  }
  fs.writeFileSync(berkas, JSON.stringify(hasil));
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [folder] = process.argv.slice(2);
  if (!folder) { console.error('Pemakaian: rekam-tutorial.mjs <folder-sementara>'); process.exit(1); }
  rekamTutorial(path.resolve(folder)).then(() => process.exit(0), (g) => { console.error(g.message); process.exit(1); });
}
