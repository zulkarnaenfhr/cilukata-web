// Merekam layar ASLI situs Cilukata (viewport HP 390x844, skala 3) menjadi beberapa "klip": deretan foto layar
// bertanda waktu, ditambah letak ketukan, waktu efek suara, dan penanda bagian. Hasil: <folder>/klip.json.
// Profil Chrome sementara dan baru, jadi tidak ada data pribadi (nama bawaan aplikasi).
//
// Pemakaian:  node --experimental-websocket tools/video/rekam.mjs <folder-sementara> [namaKlip ...]
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { bukaChrome, tidur, tunggu } from './chrome.mjs';

const PROYEK = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
export const SITUS = 'https://cilukata-web.vercel.app/';

/** Membuat perekam untuk satu sesi Chrome. */
export function buatPerekam(chrome, folder) {
  const { kirim, jalankan } = chrome;
  let klip = null;

  /** Detik sejak klip mulai (waktu jeda tidak dihitung). */
  const waktu = () => (Date.now() - klip.mulai - klip.totalJeda) / 1000;

  /** Mengambil satu foto layar; hanya disimpan bila berbeda dari sebelumnya. */
  async function foto() {
    const t = waktu();
    const { data } = await kirim('Page.captureScreenshot', { format: 'jpeg', quality: 90 });
    if (klip.jeda) return;
    const sidik = createHash('md5').update(data).digest('hex');
    if (sidik === klip.sidik) return;
    klip.sidik = sidik;
    const nama = `${klip.nama}-${String(klip.bingkai.length).padStart(4, '0')}.jpg`;
    fs.writeFileSync(path.join(folder, nama), Buffer.from(data, 'base64'));
    klip.bingkai.push({ t, file: nama });
  }

  const p = {
    jalankan,
    /** Merekam selama `aksi` berjalan. */
    async rekam(nama, aksi) {
      klip = { nama, mulai: Date.now(), totalJeda: 0, jeda: false, jalan: true, sidik: '', bingkai: [], ketuk: [], suara: [], tanda: {} };
      const k = klip;
      const putaran = (async () => { while (k.jalan) { if (!k.jeda && !k.manual) { k.sedang = foto(); await k.sedang; } await tidur(15); } })();
      await aksi();
      k.durasi = waktu();
      k.jalan = false;
      await putaran;
      console.log(`klip ${nama}: ${k.durasi.toFixed(1)} detik, ${k.bingkai.length} foto`);
      return { durasi: k.durasi, bingkai: k.bingkai, ketuk: k.ketuk, suara: k.suara, tanda: k.tanda };
    },
    tanda(nama) { klip.tanda[nama] = waktu(); },
    suara(nama, tunda = 0) { klip.suara.push({ t: waktu() + tunda, nama }); },
    /** Menghentikan rekaman sebentar untuk melompati bagian yang berulang. */
    async lompati(aksi) {
      klip.jeda = true;
      const mulai = Date.now();
      await aksi();
      await tidur(500);
      klip.totalJeda += Date.now() - mulai;
      klip.jeda = false;
    },
    diam: (detik) => tidur(detik * 1000),
    tunggu: (nama, ekspresi, batas) => tunggu(nama, () => jalankan(ekspresi), batas),
    /** Ketuk elemen hasil ekspresi JS, dengan bulatan sentuh di video. */
    async ketuk(ekspresi, { cepat = false } = {}) {
      await tunggu(`elemen ${ekspresi}`, () => jalankan(`!!(${ekspresi})`));
      await jalankan(`(${ekspresi}).scrollIntoView({ block: 'nearest', behavior: 'instant' })`);
      const r = await jalankan(`(() => { const b = (${ekspresi}).getBoundingClientRect(); return { x: b.x + b.width / 2, y: b.y + b.height / 2 }; })()`);
      if (klip && !klip.jeda) {
        klip.ketuk.push({ t: waktu() + 0.15, x: r.x, y: r.y });
        await tidur(cepat ? 200 : 420);
      }
      await jalankan(`(${ekspresi}).click()`);
      await tidur(cepat ? 60 : 250);
    },
    /** Menggulir halaman (atau wadah gulir terbesar) dengan halus sejauh `jarak` piksel. */
    async gulir(jarak, detik = 1) {
      await jalankan(`new Promise((selesai) => {
        const calon = [document.scrollingElement, ...document.querySelectorAll('*')].filter((e) => e.scrollHeight - e.clientHeight > 40
          && (e === document.scrollingElement || /(auto|scroll)/.test(getComputedStyle(e).overflowY)));
        const e = calon.sort((a, b) => (b.scrollHeight - b.clientHeight) - (a.scrollHeight - a.clientHeight))[0];
        if (!e) return selesai();
        const awal = e.scrollTop, mulai = performance.now();
        const langkah = (kini) => {
          const k = Math.min(1, (kini - mulai) / ${detik * 1000});
          e.scrollTo({ top: awal + ${jarak} * (k < 0.5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2), behavior: 'instant' });
          k < 1 ? requestAnimationFrame(langkah) : selesai();
        };
        requestAnimationFrame(langkah);
      })`);
    },
    /** Mengisi kolom teks huruf demi huruf (cara yang dibaca React). */
    async ketik(pemilih, teks) {
      for (let i = 1; i <= teks.length; i += 1) {
        await jalankan(`(() => { const el = document.querySelector(${JSON.stringify(pemilih)});
          Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(el, ${JSON.stringify(teks.slice(0, i))});
          el.dispatchEvent(new Event('input', { bubbles: true })); })()`);
        await tidur(110);
      }
    },
    /** Menggores satu garis di layar mengikuti titik-titik (piksel CSS). */
    async gores(titik) {
      // Foto layar yang berjalan bersamaan menggeser koordinat tetikus, jadi selama menggores foto diambil bergantian.
      klip.manual = true;
      await klip.sedang;
      const tetikus = (type, t) => kirim('Input.dispatchMouseEvent', { type, x: t.x, y: t.y, button: 'left', buttons: type === 'mouseReleased' ? 0 : 1, clickCount: 1 });
      await tetikus('mousePressed', titik[0]);
      for (let i = 1; i < titik.length; i += 1) {
        const a = titik[i - 1], b = titik[i];
        const n = Math.max(1, Math.round(Math.hypot(b.x - a.x, b.y - a.y) / 34));
        for (let j = 1; j <= n; j += 1) { await tetikus('mouseMoved', { x: a.x + (b.x - a.x) * j / n, y: a.y + (b.y - a.y) * j / n }); await foto(); }
      }
      await tetikus('mouseReleased', titik.at(-1));
      await tidur(120);
      await foto();
      klip.manual = false;
      await tidur(100);
    },
    async pergi(rute) { await jalankan(`location.hash = ${JSON.stringify(rute)}`); await tidur(350); },
  };
  return p;
}

// ---- potongan ekspresi untuk mencari tombol ----
export const tombol = (teks) => `[...document.querySelectorAll('button')].find((b) => !b.disabled && b.textContent.trim() === ${JSON.stringify(teks)})`;
export const tombolAwal = (teks) => `[...document.querySelectorAll('button')].find((b) => !b.disabled && b.textContent.trim().startsWith(${JSON.stringify(teks)}))`;
const tab = (teks) => `[...document.querySelectorAll('nav a, nav button')].find((b) => b.textContent.trim() === ${JSON.stringify(teks)})`;

// ---- kunci jawaban dari materi ----
/** Semua soal sebuah berkas materi, dipakai mencari jawaban benar (opsi pertama). */
export function bacaSoal(berkas) {
  const materi = JSON.parse(fs.readFileSync(path.join(PROYEK, 'public/data', berkas), 'utf8'));
  return materi.sections.flatMap((s) => s.units).flatMap((u) => u.lessons);
}

export const sudah = new Set();

/** Menjawab soal yang sedang tampil dengan benar. Mengembalikan jenisnya. */
async function jawab(p, pelajaran) {
  const layar = await p.jalankan(`(() => ({
    hasil: !document.querySelector('.soal') && !!${tombol('Lanjut')},
    match: !!document.querySelector('.pasang'),
    susun: !!document.querySelector('.susun__bank'),
    opsi: [...document.querySelectorAll('.opsi-daftar .opsi__teks')].map((b) => b.textContent.trim()),
    petunjuk: document.querySelector('.soal [data-fokus]')?.textContent ?? '',
    isi: document.querySelector('.soal')?.textContent ?? '',
  }))()`);
  if (layar.match) {
    const soal = pelajaran.exercises.find((e) => e.type === 'match' && e.pairs.every(([a]) => layar.isi.includes(a)));
    for (const [a, b] of soal.pairs) {
      for (const [kolom, teks] of [[1, a], [2, b]]) {
        await p.ketuk(`[...document.querySelectorAll('.pasang__kolom:nth-child(${kolom}) button')].find((x) => x.textContent.trim() === ${JSON.stringify(teks)})`, { cepat: true });
      }
      p.suara('match');
      await p.diam(0.35);
    }
    return 'match';
  }
  if (layar.susun) {
    const soal = pelajaran.exercises.find((e) => e.type === 'build' && (!e.question || layar.isi.includes(e.question)));
    for (const kata of soal.answer) {
      await p.ketuk(`[...document.querySelectorAll('.susun__bank button')].find((b) => !b.disabled && b.textContent.trim() === ${JSON.stringify(kata)})`, { cepat: true });
    }
    return 'build';
  }
  if (layar.opsi.length) {
    // Soal tampil berurutan sesuai materi; yang sudah dijawab tidak dipakai lagi (dua soal dengar bisa beropsi sama).
    const bersih = (t) => t.replaceAll('*', '');
    const cocok = pelajaran.exercises.filter((e) => e.options && !sudah.has(e) && e.options.length === layar.opsi.length
      && e.options.every((o) => layar.opsi.includes(bersih(o))) && (!e.prompt || layar.petunjuk.includes(bersih(e.prompt))));
    const soal = cocok.find((e) => !e.question || layar.isi.includes(bersih(e.question))) ?? cocok[0];
    sudah.add(soal);
    await p.ketuk(`[...document.querySelectorAll('.opsi-daftar button')].find((b) => b.querySelector('.opsi__teks').textContent.trim() === ${JSON.stringify(bersih(soal.options[0]))})`);
    return soal.type;
  }
  return 'info';
}

/** Menjawab, memeriksa, dan lanjut satu soal. */
export async function satuSoal(p, pelajaran, { diamUmpan = 1.4, diamSoal = 1 } = {}) {
  await p.diam(diamSoal);
  const jenis = await jawab(p, pelajaran);
  if (jenis === 'info' || jenis === 'match') {
    await p.diam(0.5);
    await p.ketuk(tombol('Lanjut'));
    return jenis;
  }
  await p.diam(0.3);
  await p.ketuk(tombol('Periksa'));
  p.suara('correct');
  await p.diam(diamUmpan);
  await p.ketuk(tombol('Lanjut'));
  return jenis;
}

/** Membuka pelajaran lewat peta: ketuk kartu pelajaran pertama lalu "Mulai". */
export async function bukaPelajaran(p) {
  await p.ketuk(`document.querySelector('[data-pelajaran]')`);
  await p.diam(0.9);
  await p.ketuk(tombol('Mulai'));
  await p.tunggu('soal', `!!document.querySelector('.soal')`);
}

/** Keluar dari pelajaran yang sedang berjalan. */
export async function keluarPelajaran(p) {
  await p.jalankan(`document.querySelector('[aria-label="Tutup pelajaran"]')?.click()`);
  await tidur(300);
  await p.jalankan(`[...document.querySelectorAll('[role=alertdialog] button')].find((b) => b.textContent === 'Keluar')?.click()`);
  await p.tunggu('peta', `location.hash === '#/peta' && !!document.querySelector('[data-pelajaran]')`);
}

/** Titik goresan sebuah aksara dalam piksel layar, mengikuti garis tengah data kamus. */
async function goresanAksara(p, ch) {
  const folder = path.join(PROYEK, 'public/data/kamus/huruf');
  const baris = fs.readdirSync(folder).map((f) => JSON.parse(fs.readFileSync(path.join(folder, f), 'utf8'))).find((d) => d[ch])[ch];
  const k = await p.jalankan(`(() => { const b = document.querySelector('.papan__kisi').getBoundingClientRect(); return { x: b.x, y: b.y, w: b.width }; })()`);
  return baris[10].split(';').map((g) => g.split(' ').map((t) => {
    const [x, y] = t.split(',').map(Number);
    return { x: k.x + x * k.w / 1024, y: k.y + (900 - y) * k.w / 1024 };
  }));
}

// ---- daftar klip; urutannya penting karena keadaan aplikasi terbawa ----
const zh = bacaSoal('course.json');
const en = bacaSoal('course_en.json');

export const KLIP = {
  // Pemakaian pertama: pilih mode, lalu peta belajar.
  async mode(p) {
    await p.diam(3.2);
    p.tanda('pilih');
    await p.ketuk(tombolAwal('Anak'));
    await p.tunggu('peta', `!!document.querySelector('[data-pelajaran]')`);
    p.tanda('peta');
    await p.diam(2);
    await p.gulir(420, 1.6);
    await p.diam(0.8);
    await p.gulir(-420, 0.8);
    await p.diam(0.6);
  },
  // Satu pelajaran Mandarin penuh: kartu materi, soal dengar, pilihan, pasangkan, lalu hasil.
  async pelajaran(p) {
    const pel = zh[0];
    await p.diam(0.8);
    await bukaPelajaran(p);
    p.tanda('materi');
    await p.diam(2.6);
    await p.ketuk(tombol('Lanjut'));
    await p.diam(1.2);
    await p.ketuk(tombol('Lanjut'));
    await p.tunggu('soal dengar', `!!document.querySelector('.dengar')`);
    p.tanda('dengar');
    await satuSoal(p, pel, { diamSoal: 1.6, diamUmpan: 2 });
    p.tanda('dengar2');
    await satuSoal(p, pel, { diamSoal: 0.7, diamUmpan: 1.2 });
    p.tanda('pilihan');
    await satuSoal(p, pel, { diamSoal: 1, diamUmpan: 1.2 });
    await p.lompati(async () => {
      for (let i = 0; i < 20; i += 1) {
        if (await p.jalankan(`!!document.querySelector('.pasang')`)) break;
        await satuSoal(p, pel, { diamSoal: 0.1, diamUmpan: 0.1 });
      }
    });
    p.tanda('pasang');
    await satuSoal(p, pel, { diamSoal: 1 });
    await p.lompati(async () => {
      for (let i = 0; i < 12; i += 1) {
        if (await p.jalankan(`!document.querySelector('.soal')`)) break;
        const terakhir = await p.jalankan(`!!document.querySelector('.opsi-daftar')`);
        await satuSoal(p, pel, { diamSoal: 0.1, diamUmpan: 0.1 });
        if (terakhir) await tidur(300);
      }
    });
    p.tanda('hasil');
    p.suara('complete');
    await p.diam(2.8);
    await p.ketuk(tombol('Lanjut'));
    await p.diam(1);
  },
  // Ganti ke bahasa Inggris dan coba satu pelajaran.
  async inggris(p) {
    // Peta digulir ke atas di luar rekaman supaya tombol pilih bahasa langsung terlihat.
    await p.lompati(() => p.gulir(-20000, 0.2));
    await p.diam(1.2);
    p.tanda('ganti');
    await p.ketuk(`[...document.querySelectorAll('.bahasa button')][1]`);
    await p.tunggu('peta Inggris', `!!document.querySelector('[data-pelajaran]')`);
    await p.diam(2);
    p.tanda('buka');
    await bukaPelajaran(p);
    const judul = en[0];
    for (let i = 0; i < 6; i += 1) {
      if (await p.jalankan(`!!document.querySelector('.opsi-daftar, .susun__bank')`)) break;
      await p.diam(0.8);
      await p.ketuk(tombol('Lanjut'));
    }
    p.tanda('soal');
    await satuSoal(p, judul, { diamSoal: 1.6, diamUmpan: 2 });
    await p.diam(1);
    await p.lompati(async () => {
      await keluarPelajaran(p);
      await p.jalankan(`[...document.querySelectorAll('.bahasa button')][0].click()`);
    });
  },
  // Kamus: cari lewat bahasa Indonesia, buka detail kata dan aksara.
  async kamus(p) {
    // Kamus diunduh sekali di luar rekaman supaya layar "Mencari..." tidak makan waktu video.
    await p.lompati(async () => {
      await p.jalankan(`location.hash = '#/kamus'`);
      await p.tunggu('kolom cari', `!!document.querySelector('input')`);
      await p.ketik('input', 'teman');
      await p.tunggu('hasil cari', `!!document.querySelector('.baris-kata')`, 30000);
      // Halaman detail kata dan aksara juga dibuka sekali (datanya dimuat terpisah).
      await p.jalankan(`(() => { const b = document.querySelector('.baris-kata'); (b.querySelector('a, button') ?? b.closest('a, button') ?? b).click(); })()`);
      await p.tunggu('detail kata', `document.body.textContent.includes('Contoh kalimat')`, 30000);
      await p.pergi('#/kamus/huruf/%E5%A5%BD');
      await p.tunggu('detail aksara', `document.querySelectorAll('.goresan').length >= 6 && !!document.querySelector('.baris-kata')`, 30000);
      await p.pergi('#/kamus');
      await p.jalankan(`document.querySelector('[aria-label="Hapus pencarian"]')?.click()`);
      await p.jalankan(`location.hash = '#/peta'`);
    });
    await p.diam(0.6);
    await p.ketuk(tab('Kamus'));
    await p.tunggu('kolom cari', `!!document.querySelector('input')`);
    await p.diam(1);
    p.tanda('ketik');
    await p.ketik('input', 'teman');
    await p.tunggu('hasil cari', `!!document.querySelector('.baris-kata')`, 30000);
    await p.diam(2);
    p.tanda('detail');
    await p.ketuk(`[...document.querySelectorAll('.baris-kata')].map((b) => b.querySelector('a, button') ?? b.closest('a, button') ?? b)[0]`);
    await p.diam(2);
    await p.gulir(380, 1.4);
    await p.diam(1);
    p.tanda('huruf');
    await p.pergi('#/kamus/huruf/%E5%A5%BD');
    await p.tunggu('aksara', `document.querySelectorAll('.goresan').length >= 6`, 30000);
    await p.gulir(-20000, 0.05); // pindah alamat tidak menggulir sendiri; mulai dari atas
    await p.diam(4);
    await p.gulir(320, 1.2);
    await p.diam(1);
  },
  // Menulis Hanzi: daftar, urutan goresan, lalu menjiplak.
  async menulis(p) {
    await p.pergi('#/menulis');
    await p.tunggu('daftar', `document.querySelectorAll('button, a').length > 10`);
    p.tanda('daftar');
    await p.diam(2.2);
    await p.pergi('#/menulis/huruf/%E5%A5%BD');
    await p.tunggu('animasi', `!!document.querySelector('.animasi')`, 30000);
    p.tanda('lihat');
    await p.diam(5);
    p.tanda('jiplak');
    await p.ketuk(tombol('Jiplak'));
    await p.tunggu('papan', `!!document.querySelector('.papan__kisi')`);
    await p.diam(0.6);
    for (const garis of await goresanAksara(p, '好')) await p.gores(garis);
    p.suara('correct');
    await p.diam(2.2);
  },
  // Video Call: pilih teman bicara dan topik, telepon berdering, lalu menjawab dengan contoh.
  async panggilan(p) {
    await p.diam(0.5);
    await p.ketuk(tab('Video Call'));
    await p.tunggu('hub', `!!document.querySelector('.kartu-tokoh')`);
    await p.diam(2.2);
    p.tanda('tokoh');
    await p.ketuk(`document.querySelectorAll('.kartu-tokoh')[0].closest('button') ?? document.querySelectorAll('.kartu-tokoh')[0]`);
    await p.diam(0.8);
    await p.ketuk(`(document.querySelector('.baris-topik button') ?? document.querySelector('.baris-topik').closest('button') ?? document.querySelector('.baris-topik'))`);
    await p.tunggu('dering', `!!document.querySelector('.telepon__dering, .telepon__hz')`);
    p.tanda('dering');
    await p.tunggu('telepon', `!!document.querySelector('.telepon__hz')?.textContent`, 30000);
    p.tanda('bicara');
    for (let i = 0; i < 2; i += 1) {
      await p.tunggu('giliranmu', `!!${tombolAwal('Bantuan')}`, 30000);
      await p.diam(2);
      await p.ketuk(tombolAwal('Bantuan'));
      p.tanda(`bantuan${i}`);
      await p.diam(1.8);
      await p.ketuk(tombol('Pakai'));
      await p.diam(1.6);
    }
    await p.lompati(async () => {
      await p.jalankan(`location.hash = '#/panggilan'`);
      await tidur(600);
      await p.jalankan(`location.hash = '#/peta'`);
    });
  },
  // Profil: statistik, pengaturan, cadangan, dan tanda bisa dipakai tanpa internet.
  async profil(p) {
    await p.diam(0.5);
    await p.ketuk(tab('Profil'));
    await p.tunggu('profil', `document.title.startsWith('Profil')`);
    p.tanda('atas');
    await p.diam(2);
    await p.gulir(520, 1.5);
    await p.diam(1.2);
    p.tanda('cadangan');
    const jarak = await p.jalankan(`(() => { const b = ${tombol('Simpan berkas cadangan')}; return b.getBoundingClientRect().top - 330; })()`);
    await p.gulir(jarak, 1.8);
    await p.diam(1.2);
    await p.ketuk(tombol('Simpan berkas cadangan'));
    await p.diam(2.2);
    p.tanda('offline');
    const lagi = await p.jalankan(`(() => { const e = [...document.querySelectorAll('p')].find((x) => x.textContent.startsWith('Sudah bisa dipakai tanpa internet')); return e.getBoundingClientRect().top - 420; })()`);
    await p.gulir(lagi, 1.6);
    await p.diam(3);
  },
};

/** Titik masuk: merekam semua klip (atau yang disebut saja, sesudah klip "mode"). */
export async function rekamSemua(folder, hanya = []) {
  fs.mkdirSync(folder, { recursive: true });
  const berkas = path.join(folder, 'klip.json');
  const hasil = fs.existsSync(berkas) ? JSON.parse(fs.readFileSync(berkas, 'utf8')) : {};
  const chrome = await bukaChrome({ lebar: 390, tinggi: 844, skala: 3, hp: true });
  try {
    await chrome.kirim('Browser.setDownloadBehavior', { behavior: 'allow', downloadPath: folder });
    await chrome.kirim('Page.navigate', { url: SITUS });
    await tunggu('pilih mode', () => chrome.jalankan(`document.querySelector('h1')?.textContent === 'Siapa yang main?'`), 40000);
    await chrome.jalankan(`navigator.serviceWorker.ready.then(() => true)`);
    // Garis fokus hanya untuk pemakai papan ketik; di HP yang disentuh tidak tampil, jadi disembunyikan di rekaman.
    await chrome.jalankan(`document.head.insertAdjacentHTML('beforeend', '<style>*:focus, *:focus-visible { outline: none !important; }</style>')`);
    const p = buatPerekam(chrome, folder);
    for (const [nama, aksi] of Object.entries(KLIP)) {
      if (hanya.length && !hanya.includes(nama)) {
        // Klip lain tetap butuh mode sudah dipilih.
        if (nama === 'mode') { await chrome.jalankan(`${tombolAwal('Anak')}.click()`); await tidur(1200); }
        continue;
      }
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

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [folder, ...hanya] = process.argv.slice(2);
  if (!folder) { console.error('Pemakaian: rekam.mjs <folder-sementara> [namaKlip ...]'); process.exit(1); }
  rekamSemua(path.resolve(folder), hanya).then(() => process.exit(0), (g) => { console.error(g.message); process.exit(1); });
}
