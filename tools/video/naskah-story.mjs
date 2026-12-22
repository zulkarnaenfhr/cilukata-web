// Naskah video promosi Instagram Story (tegak 1080x1920, di bawah 60 detik): tebak-tebakan dulu, lalu cuplikan cepat
// layar asli aplikasi, ditutup alamat situs. Susunan adegannya sama dengan naskah-anak.mjs; narasi di
// narasi-story.json. `bagian` menandai awal potongan story-1..3 (dipotong di jeda adegan, masing-masing <= 15 detik).
// Digambar panggung-anak.html dengan tambahan panggung-story.js.
import fs from 'node:fs';

export const NARASI_STORY = JSON.parse(fs.readFileSync(new URL('./narasi-story.json', import.meta.url), 'utf8'));

const k = (isi, t = 0.1, gaya, lain = {}) => ({ isi, t, gaya, ...lain });
const b = (ukuran, ...kata) => ({ ukuran, kata, ganti: kata.some((x) => x.sampai !== undefined) });
const zoom = (s, fy, fx) => ({ s, fy, fx });
const SOAL = zoom(1.6, 240);
const PAPAN = zoom(1.5, 260);
const ketuk = (klip, penanda, ke, durasi, label, kamera, lain = {}) => ({ klip, ketuk: [penanda, ke], durasi, label, kamera, ...lain });
const seg = (klip, dari, sampai, durasi, kamera = 'penuh', lain = {}) => ({ klip, dari, sampai, durasi, kamera, ...lain });
const momoBawah = (suasana = 'biasa', lain = {}) => ({ suasana, x: 165, y: 1600, lebar: 170, ...lain });
/** Lama adegan = suara + jeda, tetapi tidak pernah lebih pendek dari durasi naskah ini. */
const adegan = (a) => ({ ekor: 0.35, minimum: a.durasi, ...a });

export const STORY = [
  // Kait: teks, kartu kata, dan pertanyaan sudah tampil di bingkai pertama (t = -0.5).
  adegan({ id: 'story-01-teka', adegan: 'Riddle', bagian: true, durasi: 4.4, ekor: 2.2, latar: 'hutan', musik: 'pikir',
    judul: [b(130, k('Can you', -0.5)), b(150, k('guess it?', -0.5, 'stiker'))],
    khusus: 'tekaCepat', opsi: { kata: '鱼', bahasa: 'Mandarin' },
    momo: [{ suasana: 'berpikir', x: 430, y: 1600, lebar: 215 }],
    efek: [[0.05, 'boing'], [1.4, 'tik'], [2.4, 'tik'], [3.4, 'tik']] }),
  adegan({ id: 'story-02-jawab', adegan: 'Answer', durasi: 3.6, latar: 'laut', musik: 'B',
    judul: [b(150, k("It's a", 0)), b(180, k('FISH!', 0.15, 'stiker'))],
    khusus: 'jawab', opsi: { kata: '鱼', gambar: 'ikan', arti: 'yú = fish' },
    momo: [{ suasana: 'senang', x: 500, y: 1600, lebar: 140, lompat: [0.3, 1.4] }],
    efek: [[0.05, 'wah'], [0.3, 'boing'], [0.65, 'ting']] }),
  adegan({ id: 'story-03-momo', adegan: 'Momo and three languages', durasi: 5, latar: 'peta', musik: 'A',
    judul: [b(130, k("I'm Momo!", 0, 'stiker')), b(96, k('3 languages', 1.0))],
    khusus: 'pulauCepat',
    momo: [{ suasana: 'senang', x: 780, y: 1590, lebar: 230, lambai: true }],
    efek: [[0.3, 'pop'], [1.2, 'pop'], [2.1, 'pop']] }),
  adegan({ id: 'story-04-main', adegan: 'Play a lesson', bagian: true, durasi: 5.6, latar: 'permen', musik: 'B',
    judul: [b(140, k('Listen.', 0), k('Tap!', 0.6, 'stiker')), b(76, k('Real app screens', 1.4, 'ungu'))],
    layar: [
      ketuk('pelajaran', 'dengar', 0, 2.0, 'Your answer', SOAL, { bawah: true }),
      ketuk('pelajaran', 'dengar', 1, 1.7, 'Check!', { s: 1.15, ketuk: true }),
      seg('pelajaran', 'umpan', 'umpan+1.5', 1.9, zoom(1.25, 844), { suara: true }),
    ],
    chip: { t: 0.5, teks: 'Word meanings: Indonesian for now', y: 1500 },
    momo: [], efek: [[0.1, 'pop'], [3.8, 'wah']] }),
  adegan({ id: 'story-05-tulis', adegan: 'Write it', durasi: 4.3, latar: 'hutan', musik: 'A',
    judul: [b(128, k('Draw with', 0)), b(128, k('your finger!', 0.2, 'stiker'))],
    layar: [
      seg('tulisSalah', 'merah', 'merah+0.7', 1.0, PAPAN),
      seg('tulisSalah', 'benar', 'selesai+1', 3.3, PAPAN, { suara: true }),
    ],
    momo: [momoBawah('kaget', { sampai: 1.2 }), momoBawah('senang', { dari: 1.2, sambung: true, lompat: [3.3] })],
    balon: [{ t: 0.1, sampai: 1.1, teks: 'Oops!' }, { t: 1.3, sampai: 3.1, teks: 'Try again!' }, { t: 3.3, teks: 'Great job!' }],
    efek: [[0.1, 'buzz'], [3.3, 'ting']] }),
  adegan({ id: 'story-06-ngobrol', adegan: 'Chat with Momo', durasi: 4.8, latar: 'langit', musik: 'C',
    judul: [b(128, k('Chat with', 0)), b(140, k('Momo!', 0.2, 'stiker'))],
    layar: [
      seg('hpPanda', 'ketik', 'ketik+2.9', 2.3, zoom(1.7, 760), { label: 'Type your answer', sorot: { x: 16, y: 780, w: 252, h: 48 } }),
      seg('hpPanda', 'kirim', 'kirim+3', 2.5, zoom(1.5, 330), { suara: true }),
    ],
    chip: { t: 0.3, teks: 'Scripted buddy, not a real person', y: 1470 },
    momo: [], efek: [[0.1, 'pop']] }),
  adegan({ id: 'story-07-orangtua', adegan: 'For grown-ups', bagian: true, durasi: 4.2, latar: 'malam', musik: 'C',
    judul: [b(130, k('Hey,', 0), k('grown-ups!', 0.15, 'stiker'))],
    khusus: 'orangtua', opsi: { isi: ['Kid mode', 'No microphone<br>in Video Call', 'Scripted call buddy,<br>not a real person'], waktu: [0.2, 1.0, 1.9] },
    momo: [{ suasana: 'senang', x: 500, y: 1595, lebar: 190, lambai: true }],
    efek: [[0.2, 'ting'], [1.0, 'ting'], [1.9, 'ting']] }),
  adegan({ id: 'story-08-perangkat', adegan: 'Devices', durasi: 4.2, latar: 'langit', musik: 'B',
    judul: [b(96, k('Phone, tablet,', 0)), b(96, k('laptop!', 0.7)), b(68, k('Just open the browser', 1.5, 'stiker'))],
    khusus: 'perangkatCepat', gambar: { laptop: ['lpPeta', 3], tablet: ['tbPeta', 3], hp: ['hpPeta', 1] },
    momo: [{ suasana: 'senang', x: 500, y: 1600, lebar: 135 }],
    efek: [[0.2, 'pop'], [0.8, 'pop'], [1.4, 'pop']] }),
  adegan({ id: 'story-09-ajakan', adegan: 'Tap the link', durasi: 5.6, ekor: 1.7, latar: 'permen', musik: 'B',
    judul: [b(150, k('Come play!', 0, 'stiker')), b(92, k('Find hidden words', 0.4))],
    khusus: 'ajakanStory', momo: [],
    efek: [[0.1, 'wah'], [0.5, 'pop'], [1.8, 'boing'], [3.4, 'bintang']] }),
];
