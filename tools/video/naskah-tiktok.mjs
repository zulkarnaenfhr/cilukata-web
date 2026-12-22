// Naskah dua video gaya TikTok (tegak 1080x1920), mengikuti docs/07-naskah-tiktok.md. Digambar panggung-tiktok.html.
//
// Tiap adegan:
//   durasi, latar (warna), nomor (langkah tutorial)
//   teks     : baris-baris teks besar. Baris = daftar kata; kata = { isi, t (muncul), gaya, aktif: [dari, sampai] }
//   layar    : potongan rekaman berurutan { klip, dari, sampai, durasi, kamera, lingkari, suara }. `dari`/`sampai` detik di
//              klip atau 'penanda+detik'. Rekaman lebih pendek dari `durasi` ditahan di gambar terakhir.
//              kamera: 'penuh' | { s, fy, fx } | { s, ketuk: true } (mengikuti tombol yang diketuk).
//   khusus   : gambar buatan di panggung (lihat KHUSUS di panggung-tiktok.html); layarSampai menyembunyikan layar.
//   momo     : maskot { suasana, x, y, lebar, buka (detik ciluk ba), lompat: [detik], dari, sampai }
//   efek     : [detik, nama] dari EFEK di musik-tiktok.mjs; goyang: [detik] layar bergetar
//
// Zona aman: isi penting berada di x 0..940 dan y 180..1600 (bawah dan kanan tertutup tombol TikTok).

const k = (isi, t = 0, gaya, lain = {}) => ({ isi, t, gaya, ...lain });
/** Satu baris teks berukuran `ukuran` px. */
const b = (ukuran, ...kata) => ({ ukuran, kata });
const seg = (klip, dari, sampai, durasi, kamera = 'penuh', lain = {}) => ({ klip, dari, sampai, durasi, kamera, ...lain });
const URL_APP = 'cilukata-web.vercel.app';

/** Momo mengintip dari bawah (hiasan saja: daerah itu tertutup keterangan TikTok). */
const intip = (suasana = 'biasa', lain = {}) => ({ suasana, x: 190, y: 1900, lebar: 270, miring: 8, ...lain });

/** Video 1: promosi, 30 detik, tebak-tebakan. */
export const PROMOSI_TIKTOK = [
  { id: 'kait', durasi: 2.5, latar: 'ungu',
    teks: [b(190, k('Tebak!', -0.1, 'stiker')), b(104, k('Ini bacanya apa?', -0.1))],
    khusus: 'kait', momo: [intip('berpikir')],
    efek: [[0, 'pop'], [0.1, 'tik'], [0.9, 'tik'], [1.7, 'tik']] },
  { id: 'jawaban', durasi: 2, latar: 'kuning',
    teks: [b(225, k('māo', 0, 'putih')), b(130, k('= KUCING', 0.3, 'stikerUngu'))],
    khusus: 'jawaban', momo: [intip('senang', { lompat: [0.1, 0.9] })],
    efek: [[0, 'wah'], [0.3, 'ting']] },
  { id: 'cilukba', durasi: 2.5, latar: 'nila',
    teks: [b(100, k('Di sini, kata yang', 0)), b(100, k('ngumpet...', 0.3)), b(150, k('KETAHUAN!', 1.2, 'stiker', { goyang: true }))],
    momo: [{ suasana: 'senang', x: 510, y: 1545, lebar: 650, buka: 1.2, lompat: [1.25, 1.8] }],
    khusus: 'cilukba', efek: [[0.05, 'pop'], [1.2, 'boing'], [1.25, 'wah']] },
  { id: 'bahasa', durasi: 4, latar: 'magenta',
    teks: [b(100, k('Mandarin?', 0), k('Inggris?', 0.8)), b(100, k('Jepang?', 1.6)), b(130, k('Gas semua!', 2.4, 'stiker', { goyang: true }))],
    layar: [
      seg('hpMandarin', 2.2, 3.4, 0.8, { s: 1.75, fy: 330 }, { suara: true }),
      seg('hpInggris', 2.2, 3.4, 0.8, { s: 1.75, fy: 330 }),
      seg('hpJepang', 2.2, 3.4, 0.8, { s: 1.75, fy: 330 }),
    ],
    layarSampai: 2.4, khusus: 'tigaLayar', momo: [intip('biasa', { x: 210 })],
    gambar: { a: ['hpMandarin', 4], b: ['hpInggris', 4], c: ['hpJepang', 4] },
    efek: [[0, 'pop'], [0.8, 'wus'], [1.6, 'wus'], [2.4, 'wah']] },
  { id: 'soal', durasi: 4, latar: 'hijau',
    teks: [b(130, k('Jawab.', 0), k('Cocok.', 1.4)), b(190, k('+XP!', 2.8, 'stiker', { goyang: true }))],
    layar: [
      seg('hpPelajaran', 9.6, 10.9, 0.7, { s: 1.95, fy: 340 }, { suara: true }),
      seg('hpPelajaran', 10.9, 12.2, 0.7, { s: 1.95, fy: 700 }, { suara: true }),
      seg('hpPelajaran', 24, 28.2, 1.4, { s: 1.75, fy: 300 }, { suara: true }),
      seg('hpPelajaran', 'hasil+0.1', 'hasil+1.5', 1.2, { s: 1.95, fy: 320 }, { suara: true }),
    ],
    khusus: 'xp', momo: [intip('senang', { lompat: [2.8, 3.4] })],
    efek: [[0, 'pop'], [1.4, 'pop'], [2.8, 'wah'], [2.85, 'ting']] },
  { id: 'tulis', durasi: 4, latar: 'biru',
    teks: [b(110, k('Salah urutan?', 0)), b(150, k('KETAHUAN!', 1.1, 'stikerMerah', { goyang: true }))],
    layar: [
      seg('tulisSalah', 'mulai', 1.35, 1.1, { s: 1.9, fy: 390 }),
      seg('tulisSalah', 1.35, 1.35, 1.2, { s: 2.0, fy: 370 }),
      seg('tulisSalah', 'benar', 'selesai+0.2', 1.7, { s: 1.75, fy: 410 }, { suara: true }),
    ],
    goyang: [1.1], momo: [intip('kaget', { dari: 1.1, sampai: 2.4 }), intip('biasa', { sampai: 1.1 }), intip('senang', { dari: 2.4 })],
    efek: [[0, 'pop'], [1.1, 'buzz'], [3.55, 'ting']] },
  { id: 'panggil', durasi: 4, latar: 'ungu',
    teks: [b(100, k('Malu latihan', 0)), b(100, k('ngomong?', 0.2)), b(68, k('Latihan sama panda aja', 1.5, 'stiker')), b(34, k('Teman bicaranya berskenario', 1.5, 'chip'))],
    layar: [
      seg('hpPanda', 2.9, 3.5, 0.8, 'penuh'),
      seg('hpPanda', 'ketik', 8.9, 1.6, { s: 1.95, fy: 760 }),
      seg('hpPanda', 9, 11.2, 1.6, { s: 1.7, fy: 300 }, { suara: true }),
    ],
    momo: [intip('senang', { lompat: [1.5] })], efek: [[0, 'pop'], [1.5, 'pop']] },
  { id: 'perangkat', durasi: 3, latar: 'biru',
    teks: [b(104, k('HP, tablet, laptop.', 0)), b(80, k('Tinggal buka browser', 1.2, 'stiker'))],
    khusus: 'perangkat', gambar: { laptop: ['lpPeta', 4], tablet: ['tbPeta', 4], hp: ['hpPeta', 1] },
    momo: [intip('biasa')], efek: [[0, 'pop'], [0.4, 'pop'], [0.8, 'pop'], [1.2, 'ting']] },
  { id: 'ajakan', durasi: 4, latar: 'nila',
    teks: [b(120, k('Coba', 0, 'putih', { sampai: 2 })), b(130, k('sekarang:', 0.15, 'stiker', { sampai: 2 }))],
    teksLain: [b(130, k('Kalau 狗 apa?', 2, 'putih')), b(100, k('Tebak di komen!', 2.5, 'stiker', { goyang: true }))],
    khusus: 'ajakan', url: URL_APP,
    momo: [{ suasana: 'senang', x: 510, y: 1590, lebar: 480, lompat: [0.2, 0.9, 1.5], sampai: 2 }, intip('berpikir', { x: 200, dari: 2 })],
    efek: [[0, 'wah'], [0.9, 'boing'], [2, 'wus'], [2.05, 'pop'], [2.5, 'pop'], [3, 'ting']] },
];

/** Video 2: tutorial 8 langkah. */
export const TUTORIAL_TIKTOK = [
  { id: 'pembuka', durasi: 4, latar: 'ungu',
    teks: [b(140, k('Baru buka', -0.1, 'putih', { sampai: 1.9 })), b(150, k('Cilukata?', -0.1, 'stiker', { sampai: 1.9 }))],
    teksLain: [b(104, k('Tonton ini dulu,', 1.9)), b(130, k('cepet kok!', 2.1, 'stiker', { goyang: true }))],
    khusus: 'cilukba', momo: [{ suasana: 'senang', x: 510, y: 1545, lebar: 640, buka: 0.7, lompat: [0.75, 1.3, 2.4] }],
    efek: [[0, 'pop'], [0.7, 'boing'], [1.9, 'pop'], [2.1, 'pop']] },
  { id: 'alamat', nomor: 1, durasi: 5, latar: 'biru',
    teks: [b(120, k('Buka', 0)), b(72, k(URL_APP, 0.2, 'stiker'))],
    khusus: 'alamat', url: URL_APP, layarDari: 2.5,
    layar: [seg('mode', 0.5, 3, 2.5, 'penuh')],
    momo: [intip('biasa')], efek: [[0.4, 'tik'], [0.7, 'tik'], [1, 'tik'], [1.3, 'tik'], [1.6, 'tik'], [2, 'pop'], [2.5, 'wus']] },
  { id: 'mode', nomor: 2, durasi: 6.5, latar: 'hijau',
    teks: [b(100, k('Siapa yang main?', 0)), b(96, k('Anak atau Dewasa', 0.3, 'stiker'))],
    layar: [
      seg('mode', 3, 'pilih', 2.2, 'penuh'),
      seg('mode', 5.6, 6.66, 2.2, { s: 2, ketuk: true }),
      seg('mode', 6.68, 8.8, 2.1, 'penuh'),
    ],
    momo: [intip('berpikir', { sampai: 4.4 }), intip('senang', { dari: 4.4 })], efek: [[0, 'pop']] },
  { id: 'main', nomor: 3, durasi: 7, latar: 'magenta',
    teks: [b(104, k('Pilih bahasa,', 0)), b(96, k('lalu pencet MAIN', 0.3, 'stiker'))],
    layar: [
      seg('tombolMain', 1.2, 2.38, 1.5, { s: 2, ketuk: true }),
      seg('tombolMain', 2.4, 4, 1.2, 'penuh'),
      seg('tombolMain', 4.34, 5.43, 1.1, { s: 2, ketuk: true }),
      seg('tombolMain', 7.72, 8.81, 1.7, { s: 2, ketuk: true }),
      seg('tombolMain', 8.83, 11, 1.5, 'penuh'),
    ],
    momo: [intip()], efek: [[0, 'pop']] },
  { id: 'jawab', nomor: 4, durasi: 10, latar: 'ungu',
    teks: [
      b(84, k('Jawab', 0, 'putih', { aktif: [0, 2.5] }), k('→', 0), k('Periksa', 0, 'putih', { aktif: [2.5, 6.3] })),
      b(84, k('→', 0), k('Lanjut', 0, 'putih', { aktif: [6.3, 7.7] }), k('→', 0), k('+XP', 0, 'putih', { aktif: [7.7, 10] })),
    ],
    layar: [
      seg('pelajaran', 15, 16.4, 1, 'penuh'),
      seg('pelajaran', 16.4, 17.49, 1.5, { s: 2, ketuk: true }),
      seg('pelajaran', 17.9, 19.19, 2, { s: 1.9, ketuk: true }),
      seg('pelajaran', 19.25, 21, 1.8, { s: 1.85, fy: 700 }, { suara: true }),
      seg('pelajaran', 21.6, 22.69, 1.4, { s: 1.9, ketuk: true }),
      seg('pelajaran', 'hasil+0.1', 'hasil+2.3', 2.3, { s: 1.85, fy: 330 }, { suara: true }),
    ],
    khusus: 'xp', xpDari: 7.8, momo: [intip('biasa', { sampai: 4.5 }), intip('senang', { dari: 4.5, lompat: [7.8] })], efek: [[0, 'pop'], [7.8, 'wah']] },
  { id: 'salah', nomor: 5, durasi: 8.5, latar: 'biru',
    teks: [b(104, k('Salah? Santai,', 0)), b(96, k('diulang di sini', 0.3, 'stiker'))],
    layar: [
      seg('pelajaran', 24.3, 25.09, 1.1, { s: 1.9, ketuk: true }),
      seg('pelajaran', 25.9, 26.89, 0.9, { s: 1.9, ketuk: true }),
      seg('pelajaran', 27.1, 29.4, 2.2, { s: 1.8, fy: 690 }, { suara: true }),
      seg('ulang', 0.6, 2.69, 2.1, { s: 1.9, ketuk: true }),
      seg('ulang', 2.8, 5.8, 2.2, { s: 1.7, fy: 300 }),
    ],
    momo: [intip('kaget', { sampai: 4.2 }), intip('senang', { dari: 4.2 })], efek: [[0, 'pop']] },
  { id: 'nulis', nomor: 6, durasi: 9, latar: 'hijau',
    teks: [
      b(78, k('Nulis:', 0), k('Lihat', 0, 'putih', { aktif: [0, 2.6] })),
      b(78, k('→', 0), k('Jiplak', 0, 'putih', { aktif: [2.6, 5.8] })),
      b(78, k('→', 0), k('Dari ingatan', 0, 'putih', { aktif: [5.8, 9] })),
    ],
    layar: [
      seg('menulis', 'lihat+0.3', 'jiplak-0.4', 2.6, { s: 1.8, fy: 390 }),
      seg('menulis', 10.4, 11.39, 1, { s: 2, ketuk: true }),
      seg('menulis', 11.6, 17.4, 2.2, { s: 1.8, fy: 390 }, { suara: true }),
      seg('menulis', 18.1, 19.09, 0.9, { s: 2, ketuk: true }),
      seg('menulis', 19.3, 24.8, 2.3, { s: 1.8, fy: 420 }, { suara: true }),
    ],
    momo: [intip()], efek: [[0, 'pop'], [2.6, 'pop'], [5.8, 'pop']] },
  { id: 'panggilan', nomor: 7, durasi: 10.5, latar: 'ungu',
    teks: [
      b(120, k('Video Call:', 0)), b(88, k('ngomong atau ketik', 0.3, 'stiker')),
      b(40, k('Ngomong: hanya Mode Dewasa', 0, 'chip', { sampai: 7.5 }), k('Mode Anak: cukup ketik', 7.5, 'chip')),
    ],
    layar: [
      seg('mikrofon', 12, 13.4, 1.2, 'penuh'),
      seg('mikrofon', 13.55, 14.59, 1.4, { s: 1.8, ketuk: true }),
      seg('mikrofon', 15.2, 16.8, 1.2, { s: 1.8, fy: 700 }),
      seg('mikrofon', 17.1, 21.4, 2.4, { s: 1.95, fy: 690 }),
      seg('mikrofon', 'terkirim+0.2', 'terkirim+1.5', 1.3, { s: 1.7, fy: 300 }),
      seg('panggilan', 'ketik+1.2', 24.9, 1.7, { s: 1.9, fy: 760 }),
      seg('panggilan', 24.95, 27.2, 1.3, { s: 1.7, fy: 300 }, { suara: true }),
    ],
    momo: [intip('biasa', { sampai: 4 }), intip('berpikir', { dari: 4, sampai: 7.5 }), intip('senang', { dari: 7.5 })], efek: [[0, 'pop']] },
  { id: 'pasang', nomor: 8, durasi: 7.5, latar: 'biru',
    teks: [b(120, k('Pasang di', 0)), b(120, k('layar utama', 0.3, 'stiker'))],
    layar: [seg('pasang', 1.2, 4.4, 3, { s: 1.95, fy: 230 }, { lingkari: true })],
    layarSampai: 3, khusus: 'pasang', momo: [intip('senang', { lompat: [6] })],
    efek: [[0, 'pop'], [3, 'wus'], [3.3, 'pop'], [4.3, 'pop'], [5.6, 'ting']] },
  { id: 'penutup', durasi: 5, latar: 'ungu',
    teks: [b(110, k('SIMPAN video ini', 0, 'stiker', { goyang: true })), b(92, k('biar nggak lupa.', 0.4)), b(78, k('Selamat ngintip kata!', 1.8, 'stikerUngu'))],
    khusus: 'penutup', url: URL_APP,
    momo: [{ suasana: 'senang', x: 510, y: 1420, lebar: 520, lompat: [0.2, 1.8, 2.6, 3.4] }],
    efek: [[0, 'wah'], [0.4, 'pop'], [1.8, 'boing'], [2.6, 'ting']] },
];
