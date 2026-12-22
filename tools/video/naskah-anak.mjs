// Naskah dua video anak (versi 3, tegak 1080x1920): petualangan berburu "hidden words" bersama panda Momo.
// Narasi dan teks layar bahasa Inggris sederhana; layar aplikasi adalah rekaman asli dengan bahasa tampilan Inggris
// (rekam-anak.mjs), label menunjuk tombol yang disorot. Teks narasi ada di narasi-anak.json. Digambar panggung-anak.html.
//
// Tiap adegan (waktu dalam detik naskah):
//   id, adegan (nama pendek), durasi, ekor (sisa hening sesudah narasi), latar, musik (A, B, pikir, C)
//   nomor (misi tutorial), hadiah (teks bintang di akhir misi)
//   judul  : baris teks besar; kata = { isi, t (muncul), gaya, sampai }
//   layar  : potongan rekaman berurutan { klip, durasi, dari, sampai | ketuk: [penanda, ke], kamera, label, sorot, bawah }
//   khusus + opsi : gambar buatan (lihat KHUSUS di panggung-tiktok.html); layarDari/layarSampai membatasi layar
//   momo   : { suasana, x, y, lebar, buka, lompat, lambai, dari, sampai, sambung (tanpa letupan masuk) }
//   balon  : [{ t, sampai, teks }]; chip : { t, teks, y }; efek : [detik, nama]
import fs from 'node:fs';

export const NARASI = JSON.parse(fs.readFileSync(new URL('./narasi-anak.json', import.meta.url), 'utf8'));

const k = (isi, t = 0.15, gaya, lain = {}) => ({ isi, t, gaya, ...lain });
/** Satu baris teks berukuran `ukuran` px. */
const b = (ukuran, ...kata) => ({ ukuran, kata, ganti: kata.some((x) => x.sampai !== undefined) });
const zoom = (s, fy, fx) => ({ s, fy, fx });
const DEKAT = (s = 1.9) => ({ s, ketuk: true });
/** Soal pilihan: pertanyaan, hurufnya, dan semua pilihan tetap terlihat. */
const SOAL = zoom(1.6, 240);
/** Latihan menulis: tombol tahap, kotak tulis, dan petunjuknya. */
const PAPAN = zoom(1.5, 260);
/** Potongan yang berakhir dengan ketukan tombol (disorot dan diberi label). */
const ketuk = (klip, penanda, ke, durasi, label, kamera = DEKAT(), lain = {}) => ({ klip, ketuk: [penanda, ke], durasi, label, kamera, ...lain });
/** Label di bawah tombolnya, supaya tidak menutupi huruf yang ditanyakan di atas pilihan. */
const DI_BAWAH = { bawah: true };
/** Potongan rekaman biasa. `dari`/`sampai`: detik klip atau 'penanda+detik'. */
const seg = (klip, dari, sampai, durasi, kamera = 'penuh', lain = {}) => ({ klip, dari, sampai, durasi, kamera, ...lain });

/** Momo kecil di bawah layar. */
const momoBawah = (suasana = 'biasa', lain = {}) => ({ suasana, x: 165, y: 1600, lebar: 170, ...lain });
const momoPikir = [{ suasana: 'berpikir', x: 430, y: 1600, lebar: 215 }];
const momoSorak = (lompat) => [{ suasana: 'senang', x: 500, y: 1600, lebar: 140, lompat }];

/** Adegan tebak-tebakan: kartu kata, lalu hitung mundur tiga detik terakhir. */
const teka = (id, adegan, kata, bahasa, durasi, latar, judul, lain = {}) => ({
  id, adegan, durasi, ekor: 3.3, minimum: durasi * 0.85, latar, musik: 'pikir', judul,
  khusus: 'teka', opsi: { kata, bahasa }, momo: momoPikir,
  efek: [[0.25, 'naik'], [durasi - 3, 'tik'], [durasi - 2, 'tik'], [durasi - 1, 'tik']], ...lain,
});
const jawab = (id, adegan, kata, gambar, arti, durasi, latar, judul, lain = {}) => ({
  id, adegan, durasi, minimum: 4.5, latar, musik: 'B', judul, khusus: 'jawab', opsi: { kata, gambar, arti },
  momo: momoSorak([0.3, 1.4]), efek: [[0.05, 'wah'], [0.3, 'boing'], [0.65, 'ting']], ...lain,
});

// ---------------------------------------------------------------- Video 1: promosi
export const PROMOSI_ANAK = [
  { id: 'promo-01-psst', adegan: 'Hidden words', durasi: 5.5, latar: 'hutan', musik: 'A',
    judul: [b(150, k('Psst...', 0.15, 'stiker')), b(124, k('Words are', 1.2)), b(124, k('hiding!', 1.4))],
    khusus: 'semak', opsi: { kata: ['鱼', 'ねこ', '苹果'], tinggiJudul: 470 },
    momo: [{ suasana: 'kaget', x: 500, y: 1600, lebar: 290, buka: 3.6 }],
    efek: [[0.6, 'naik'], [1.5, 'pop'], [2.4, 'pop'], [3.6, 'boing']] },
  { id: 'promo-02-momo', adegan: 'Meet Momo', durasi: 6.5, latar: 'langit', musik: 'B',
    judul: [b(140, k('Peek-a-boo!', 1.0, 'stiker')), b(120, k("I'm Momo!", 2.2))],
    khusus: 'pesta', opsi: { konfeti: 1.0 },
    momo: [
      { suasana: 'senang', x: 500, y: 1540, lebar: 600, buka: 1.0, lompat: [1.1], sampai: 3.2 },
      { suasana: 'senang', x: 470, y: 1540, lebar: 600, lambai: true, lompat: [4.6], dari: 3.2, sambung: true },
    ],
    efek: [[1.0, 'boing'], [1.05, 'wah'], [3.2, 'pop'], [4.6, 'lompat']] },
  teka('promo-03-teka-ikan', 'Riddle: fish', '鱼', 'Mandarin', 7, 'hutan',
    [b(116, k('What is this', 0.2)), b(116, k('word?', 0.35)), b(84, k('Take a guess!', 2.4, 'stiker'))]),
  jawab('promo-04-ikan', 'Answer: fish', '鱼', 'ikan', 'yú = fish', 5, 'laut',
    [b(150, k("It's a", 0.1)), b(180, k('FISH!', 0.3, 'stiker'))]),
  teka('promo-05-teka-kucing', 'Riddle: cat', 'ねこ', 'Japanese', 5.5, 'malam',
    [b(126, k('One more!', 0.2)), b(92, k('What is it?', 1.4, 'stiker'))]),
  jawab('promo-06-kucing', 'Answer: cat', 'ねこ', 'kucing', 'neko = cat', 5, 'permen',
    [b(160, k('Neko!', 0.1)), b(150, k('MEOW!', 0.9, 'stiker'))]),
  { id: 'promo-07-pulau', adegan: 'Three languages', durasi: 9, minimum: 8, latar: 'peta', musik: 'A',
    judul: [b(130, k('3 languages!', 0.15, 'stiker')), b(84, k('Pick your island', 0.3, 'putih', { sampai: 4.8 }), k('Real app screens', 4.8))],
    khusus: 'bahasa', opsi: { ganti: 4.8 }, gambar: { a: ['hpMandarin', 3], b: ['hpInggris', 3], c: ['hpJepang', 3] },
    chip: { t: 3.4, teks: 'Japanese: Hiragana to N1 &nbsp;|&nbsp; N2, N1 = beta', y: 1520 },
    efek: [[0.3, 'pop'], [1.6, 'pop'], [2.9, 'pop'], [4.8, 'wus']] },
  { id: 'promo-07b-tampilan', adegan: 'App language', durasi: 9, latar: 'langit', musik: 'C',
    judul: [b(116, k('Buttons in', 0.15)), b(116, k('English too!', 0.35, 'stiker'))],
    layar: [
      ketuk('bahasaUi', 'layar', 0, 4.2, 'Indonesian', DEKAT(1.5)),
      ketuk('bahasaUi', 'layar', 1, 4.8, 'English', DEKAT(1.5)),
    ],
    chip: { t: 1.2, teks: 'Word meanings: still Indonesian', y: 1500 },
    momo: [], efek: [[0.1, 'pop']] },
  { id: 'promo-08-main', adegan: 'Play a lesson', durasi: 8, latar: 'permen', musik: 'B',
    judul: [b(140, k('Listen.', 0.15), k('Tap!', 1.0, 'stiker')), b(92, k('Every answer counts', 3.6, 'ungu'))],
    layar: [
      ketuk('pelajaran', 'dengar', 0, 2.4, 'Your answer', SOAL, DI_BAWAH),
      ketuk('pelajaran', 'dengar', 1, 2.0, 'Check!', DEKAT(1.15)),
      seg('pelajaran', 'umpan', 'umpan+1.5', 1.6, 'penuh', { suara: true }),
      seg('pelajaran', 'hasil+0.1', 'hasil+2.1', 2.0, zoom(1.75, 330), { suara: true }),
    ],
    momo: [momoBawah('berpikir', { sampai: 4.4 }), momoBawah('senang', { dari: 4.4, sambung: true, lompat: [4.6] })],
    balon: [{ t: 0.4, sampai: 4.3, teks: 'Which one is it?' }, { t: 4.5, teks: 'Yay, you got it!' }],
    efek: [[0.1, 'pop'], [4.5, 'wah']] },
  { id: 'promo-09-tulis', adegan: 'Write it', durasi: 8, latar: 'hutan', musik: 'A',
    judul: [b(128, k('Draw it with', 0.15)), b(128, k('your finger!', 0.35, 'stiker'))],
    layar: [
      seg('tulisSalah', 'mulai-0.3', 'merah', 1.4, PAPAN),
      seg('tulisSalah', 'merah', 'merah+0.7', 1.6, PAPAN),
      seg('tulisSalah', 'benar', 'selesai+1.5', 5.0, PAPAN, { suara: true }),
    ],
    momo: [momoBawah('kaget', { sampai: 3.2 }), momoBawah('senang', { dari: 3.2, sambung: true, lompat: [6.4] })],
    balon: [{ t: 1.4, sampai: 3.1, teks: 'Oops! Wrong order.' }, { t: 3.4, sampai: 6, teks: 'Try again!' }, { t: 6.2, teks: 'Great job!' }],
    efek: [[0.1, 'pop'], [1.4, 'buzz'], [6.3, 'ting']] },
  { id: 'promo-10-ngobrol', adegan: 'Chat with Momo', durasi: 9, latar: 'langit', musik: 'C',
    judul: [b(128, k('Chat with', 0.15)), b(140, k('Momo!', 0.35, 'stiker'))],
    layar: [
      seg('hpPanda', 'hub', 'hub+1.6', 1.8, zoom(1.35, 420)),
      seg('hpPanda', 'ketik', 'ketik+2.9', 3.4, zoom(1.7, 760), { label: 'Type your answer', sorot: { x: 16, y: 780, w: 252, h: 48 } }),
      seg('hpPanda', 'kirim', 'kirim+3', 3.8, zoom(1.5, 330), { suara: true }),
    ],
    chip: { t: 0.8, teks: 'Scripted buddy, not a real person', y: 1470 },
    momo: [],
    efek: [[0.1, 'pop'], [5.3, 'ting']] },
  { id: 'promo-11-kamus', adegan: 'Dictionary', durasi: 5, latar: 'peta', musik: 'A',
    judul: [b(116, k('Look up words', 0.15, 'stiker'))],
    layar: [
      seg('kamus', 'ketik+1', 'ketik+2.7', 2.4, zoom(1.75, 230), { label: 'Search', sorot: { x: 16, y: 72, w: 358, h: 52 } }),
      seg('kamus', 'detail+1.6', 'detail+3.6', 2.6, zoom(1.5, 330)),
    ],
    momo: [momoBawah('berpikir')], balon: [{ t: 0.6, teks: 'Curious?' }],
    efek: [[0.1, 'pop']] },
  { id: 'promo-12-orangtua', adegan: 'For grown-ups', durasi: 7.5, minimum: 7, latar: 'malam', musik: 'C',
    judul: [b(130, k('Hey,', 0.15), k('grown-ups!', 0.3, 'stiker'))],
    khusus: 'orangtua', opsi: { isi: ['Kid mode', 'No microphone<br>in Video Call', 'Scripted call buddy,<br>not a real person'], waktu: [1.0, 2.6, 4.4] },
    momo: [{ suasana: 'senang', x: 500, y: 1595, lebar: 190, lambai: true }],
    efek: [[1.0, 'ting'], [2.6, 'ting'], [4.4, 'ting']] },
  { id: 'promo-13-perangkat', adegan: 'Devices', durasi: 6, latar: 'langit', musik: 'B',
    judul: [b(96, k('Phone, tablet,', 0.15)), b(96, k('laptop!', 1.4)), b(68, k('Just open the browser', 2.8, 'stiker'))],
    khusus: 'perangkat', gambar: { laptop: ['lpPeta', 3], tablet: ['tbPeta', 3], hp: ['hpPeta', 1] },
    momo: [{ suasana: 'senang', x: 500, y: 1600, lebar: 135 }],
    efek: [[0.2, 'pop'], [1.4, 'pop'], [2.6, 'pop'], [2.8, 'ting']] },
  { id: 'promo-14-ajakan', adegan: 'Come play', durasi: 8.5, ekor: 2.2, latar: 'permen', musik: 'B',
    judul: [b(160, k('Come play!', 0.15, 'stiker')), b(96, k('Find hidden words', 1.0))],
    khusus: 'ajakan',
    momo: [{ suasana: 'senang', x: 500, y: 1540, lebar: 320, lambai: true, lompat: [1.2, 3.2, 5.6] }],
    efek: [[0.3, 'wah'], [0.5, 'pop'], [3.2, 'boing'], [5.6, 'bintang']] },
];

// ---------------------------------------------------------------- Video 2: tutorial sembilan misi
/** Tutorial tidak dipercepat bila narasinya pendek: anak perlu waktu untuk melihat tiap ketukan. */
export const TUTORIAL_ANAK = [
  { id: 'tut-00-halo', adegan: 'Hello', durasi: 8.5, latar: 'langit', musik: 'A',
    judul: [b(150, k("Hi, I'm Momo!", 0.2, 'stiker')), b(104, k("Let's learn", 2.4)), b(104, k('to play!', 2.6))],
    khusus: 'pesta', opsi: {},
    momo: [{ suasana: 'senang', x: 470, y: 1540, lebar: 600, lambai: true, lompat: [1.0, 5.0] }],
    efek: [[0.2, 'wah'], [1.0, 'lompat'], [2.4, 'pop'], [5.0, 'lompat']] },
  { id: 'tut-01-peta', adegan: 'Mission map', durasi: 7.5, latar: 'peta', musik: 'A',
    judul: [b(140, k('Mission map!', 0.15, 'stiker')), b(92, k('9 missions, 9 stars', 1.8))],
    khusus: 'petaMisi', opsi: { aktif: 0, selesai: 0 },
    efek: [[0.2, 'pop'], [0.6, 'pop'], [1.0, 'pop'], [1.8, 'bintang']] },
  { id: 'tut-02-buka', adegan: 'Mission 1: open the website', nomor: 1, hadiah: 'Star 1!', durasi: 12, ekor: 3, latar: 'hutan', musik: 'A',
    judul: [b(108, k('Open the', 0.15)), b(108, k('website', 0.3, 'stiker'))],
    khusus: 'alamat', opsi: { sampai: 6.4 }, layarDari: 6.4,
    layar: [seg('mode', 'layar+0.5', 'layar+4', 5.6, zoom(1.0, 420))],
    chip: { t: 1.2, teks: 'Type it in your web browser', y: 1500 },
    momo: [],
    efek: [[0.9, 'tik'], [1.5, 'tik'], [2.1, 'tik'], [2.7, 'tik'], [3.3, 'tik'], [3.9, 'tik'], [4.8, 'ting'], [6.4, 'wus']] },
  { id: 'tut-02b-tampilan', adegan: 'App language', durasi: 12, latar: 'malam', musik: 'C',
    judul: [b(108, k('Pick your', 0.15)), b(108, k('buttons!', 0.35, 'stiker'))],
    layar: [
      seg('bahasaUi', 'layar', 'layar+1', 2.0, 'penuh'),
      ketuk('bahasaUi', 'layar', 0, 4.0, 'Indonesian', DEKAT(1.5)),
      ketuk('bahasaUi', 'layar', 1, 4.0, 'English', DEKAT(1.5)),
      seg('bahasaUi', 'akhir-1.5', 'akhir', 2.0, 'penuh'),
    ],
    chip: { t: 6, teks: 'Word meanings: still Indonesian', y: 1500 },
    momo: [], efek: [[0.1, 'pop']] },
  { id: 'tut-03-siapa', adegan: 'Mission 2: who is playing', nomor: 2, hadiah: 'Star 2!', durasi: 14, ekor: 2.8, latar: 'langit', musik: 'B',
    judul: [b(100, k('Who is playing?', 0.15)), b(88, k('Tap "Kid"', 3.2, 'stiker'))],
    layar: [
      seg('mode', 'layar+0.5', 'pilih', 3.4, 'penuh'),
      ketuk('mode', 'pilih', 0, 4.6, 'Kid'),
      seg('mode', 'pilih+2.2', 'pilih+5', 6.0, 'penuh'),
    ],
    momo: [momoBawah('berpikir', { sampai: 8 }), momoBawah('senang', { dari: 8, sambung: true, lompat: [8.2] })],
    balon: [{ t: 0.6, sampai: 7.6, teks: 'Are you a kid?' }, { t: 8.2, teks: 'Kid mode is on!' }],
    efek: [[0.1, 'pop'], [8.2, 'ting']] },
  { id: 'tut-04-bahasa', adegan: 'Mission 3: pick a language and play', nomor: 3, hadiah: 'Star 3!', durasi: 17.2, ekor: 2.8, latar: 'permen', musik: 'B',
    judul: [b(100, k('Pick a language', 0.15, 'putih', { sampai: 8.4 }), k('Then press', 8.4)), b(92, k('PLAY!', 8.6, 'stiker'))],
    layar: [
      ketuk('tombolMain', 'peta', 0, 2.8, 'English', DEKAT(1.7)),
      ketuk('tombolMain', 'peta', 1, 2.8, 'Japanese', DEKAT(1.7)),
      ketuk('tombolMain', 'peta', 2, 2.8, 'Mandarin', DEKAT(1.7)),
      ketuk('tombolMain', 'main', 0, 4.4, 'PLAY', DEKAT(1.7)),
      seg('tombolMain', 'buka+0.3', 'buka+2.5', 4.4, 'penuh'),
    ],
    momo: [momoBawah('biasa', { sampai: 8.4 }), momoBawah('senang', { dari: 8.4, sambung: true, lompat: [12.6] })],
    balon: [{ t: 0.6, sampai: 8.2, teks: 'Which one today?' }, { t: 8.6, teks: 'Press the big button!' }],
    efek: [[0.1, 'pop']] },
  teka('tut-05-teka-apel', 'Riddle: apple', '苹果', 'Mandarin', 8, 'malam',
    [b(140, k('Quick riddle!', 0.2, 'stiker')), b(100, k('What is this?', 1.2))]),
  jawab('tut-06-apel', 'Answer: apple', '苹果', 'apel', 'píngguǒ = apple', 5.5, 'permen',
    [b(130, k('An APPLE!', 0.1, 'stiker')), b(110, k('Yummy!', 1.6))]),
  { id: 'tut-07-peta-tiga', adegan: 'Map: three stars', durasi: 6, latar: 'peta', musik: 'A',
    judul: [b(130, k('3 stars!', 0.15, 'stiker')), b(100, k('Keep going!', 1.4))],
    khusus: 'petaMisi', opsi: { aktif: 4, selesai: 3 },
    efek: [[0.2, 'bintang'], [1.1, 'lompat']] },
  { id: 'tut-08-pelajaran', adegan: 'Mission 4: play a lesson', nomor: 4, hadiah: 'Star 4!', durasi: 18.4, ekor: 2.8, latar: 'hutan', musik: 'B',
    judul: [b(108, k('Play a lesson', 0.15, 'stiker')), b(76, k('Tap, then Check', 4, 'putih', { sampai: 8.4 }), k('Then Next!', 8.4, 'putih'))],
    layar: [
      ketuk('pelajaran', 'dengar', 0, 4.4, 'Your answer', SOAL, DI_BAWAH),
      ketuk('pelajaran', 'dengar', 1, 3.8, 'Check', DEKAT(1.15)),
      ketuk('pelajaran', 'dengar', 2, 3.6, 'Next'),
      seg('pelajaran', 'pasang+1.6', 'pasang+4.6', 2.6, zoom(1.45, 430), { suara: true }),
      seg('pelajaran', 'hasil+0.1', 'hasil+3', 4.0, zoom(1.7, 330), { suara: true }),
    ],
    momo: [momoBawah('biasa', { sampai: 14.4 }), momoBawah('senang', { dari: 14.4, sambung: true, lompat: [14.6] })],
    balon: [{ t: 0.5, sampai: 4.2, teks: 'Look closely!' }, { t: 4.6, sampai: 14, teks: 'Take your time.' }, { t: 14.6, teks: 'Hooray! Points!' }],
    efek: [[0.1, 'pop'], [14.6, 'wah']] },
  { id: 'tut-09-ulang', adegan: 'Mission 5: try again', nomor: 5, hadiah: 'Star 5!', durasi: 17, ekor: 2.8, latar: 'permen', musik: 'C',
    judul: [b(108, k('Oops?', 0.15, 'stiker'), k("It's okay!", 1.4)), b(84, k('Practice it again', 8.6, 'ungu'))],
    layar: [
      ketuk('pelajaran', 'salah', 0, 2.2, 'Oops!', SOAL, DI_BAWAH),
      ketuk('pelajaran', 'salah', 1, 2.0, 'Check', DEKAT(1.15)),
      seg('pelajaran', 'umpanSalah', 'umpanSalah+1.6', 2.6, 'penuh', { suara: true }),
      seg('ulang', 'buku', 'buku+2.4', 2.4, zoom(1.5, 200), { sorot: { x: 16, y: 123, w: 358, h: 143 } }),
      ketuk('ulang', 'latihan', 0, 2.4, 'Practice', zoom(1.5, 200)),
      ketuk('ulang', 'latihan', 1, 2.4, 'Your answer', SOAL, DI_BAWAH),
      seg('ulang', 'umpanUlang', 'umpanUlang+1.5', 3.0, 'penuh', { suara: true }),
    ],
    momo: [momoBawah('kaget', { sampai: 8 }), momoBawah('senang', { dari: 8, sambung: true })],
    balon: [{ t: 0.6, sampai: 7.8, teks: 'Mistakes are okay.' }, { t: 8.2, teks: 'You can do it!' }],
    efek: [[0.1, 'pop']] },
  { id: 'tut-10-kamus', adegan: 'Mission 6: dictionary', nomor: 6, hadiah: 'Star 6!', durasi: 17, ekor: 2.8, latar: 'langit', musik: 'A',
    judul: [b(108, k('Words', 0.15, 'stiker'), k('= Dictionary', 0.4)), b(84, k('"pengyou" = friend', 5, 'ungu', { sampai: 12.5 }), k('See how to write it', 12.5, 'ungu'))],
    layar: [
      ketuk('kamus', 0, 0, 2.6, 'Words', 'penuh'),
      seg('kamus', 'ketik+1', 'ketik+2.7', 3.8, zoom(1.75, 230), { label: 'Type pinyin', sorot: { x: 16, y: 72, w: 358, h: 52 } }),
      ketuk('kamus', 'detail', 0, 3.6, 'Tap the word', DEKAT(1.6)),
      seg('kamus', 'detail+2', 'huruf-0.2', 3.2, zoom(1.3, 420)),
      seg('kamus', 'huruf+1', 'huruf+5.5', 3.8, zoom(1.45, 380)),
    ],
    momo: [momoBawah('berpikir')], balon: [{ t: 0.6, teks: 'Curious about a word?' }],
    efek: [[0.1, 'pop']] },
  teka('tut-11-teka-anjing', 'Riddle: dog', 'いぬ', 'Japanese', 8, 'hutan',
    [b(130, k('Riddle time!', 0.2, 'stiker')), b(96, k('It says', 1.4)), b(96, k('"woof woof"', 1.6))]),
  jawab('tut-12-anjing', 'Answer: dog', 'いぬ', 'anjing', 'inu = dog', 5, 'langit',
    [b(160, k('Inu!', 0.1)), b(130, k('WOOF!', 0.8, 'stiker'))]),
  { id: 'tut-13-peta-enam', adegan: 'Map: six stars', durasi: 5.5, latar: 'peta', musik: 'A',
    judul: [b(130, k('6 stars!', 0.15, 'stiker')), b(100, k('3 more to go', 1.2))],
    khusus: 'petaMisi', opsi: { aktif: 7, selesai: 6 },
    efek: [[0.2, 'bintang'], [1.1, 'lompat']] },
  { id: 'tut-14-tulis', adegan: 'Mission 7: writing', nomor: 7, hadiah: 'Star 7!', durasi: 22.5, ekor: 2.8, latar: 'malam', musik: 'C',
    judul: [
      b(128, k('Write it!', 0.15, 'stiker')),
      b(84, k('1. Watch', 0.6, 'putih', { sampai: 6 }), k('2. Trace', 6, 'putih', { sampai: 12 }), k('3. From memory', 12, 'putih', { sampai: 17 }), k('Hanzi too!', 17)),
    ],
    layar: [
      seg('menulis', 'lihat+0.3', 'lihat+4.3', 5.8, PAPAN),
      ketuk('menulis', 'jiplak', 0, 2.2, 'Trace', DEKAT(1.4)),
      seg('menulis', 'jiplak+1.3', 'ingatan', 4.0, PAPAN, { suara: true }),
      ketuk('menulis', 'ingatan', 0, 2.2, 'From memory', DEKAT(1.4)),
      seg('menulis', 'ingatan+1.6', 'ingatan+6', 3.2, PAPAN, { suara: true }),
      seg('hanzi', 'jiplak+1.3', 'jiplak+5.5', 5.1, PAPAN, { suara: true }),
    ],
    momo: [momoBawah('berpikir', { sampai: 6 }), momoBawah('senang', { dari: 6, sambung: true })],
    balon: [{ t: 0.6, sampai: 5.8, teks: 'Watch the lines.' }, { t: 6.2, sampai: 11.8, teks: 'Follow with a finger!' }, { t: 12.2, sampai: 16.8, teks: 'No peeking!' }, { t: 17.2, teks: 'Big brain!' }],
    efek: [[0.1, 'pop'], [6, 'pop'], [12, 'pop'], [17, 'pop']] },
  { id: 'tut-15-video', adegan: 'Mission 8: Video Call', nomor: 8, durasi: 21, latar: 'hutan', musik: 'A',
    judul: [b(108, k('Video Call', 0.15, 'stiker')), b(80, k('Stuck? Tap Help', 8, 'ungu', { sampai: 13.5 }), k('Type, then send!', 13.5, 'ungu'))],
    layar: [
      ketuk('panggilan', 'hub', 0, 2.6, 'Video Call', DEKAT(1.7)),
      ketuk('panggilan', 'tokoh', 0, 3.0, 'Pick a friend', DEKAT(1.45)),
      seg('panggilan', 'dering', 'giliran+1', 2.6, 'penuh'),
      ketuk('panggilan', 'bantuan', 0, 3.0, 'Help', DEKAT(1.7)),
      seg('panggilan', 'bantuan+1.5', 'bantuan+2.8', 2.4, zoom(1.45, 500)),
      seg('panggilan', 'ketik', 'ketik+3.2', 3.0, zoom(1.7, 760), { label: 'Type here', sorot: { x: 16, y: 780, w: 252, h: 48 } }),
      ketuk('panggilan', 'ketik', 0, 2.2, 'Send', DEKAT(1.7)),
      seg('panggilan', 'kirim+0.2', 'kirim+2.7', 2.2, zoom(1.5, 330), { suara: true }),
    ],
    momo: [momoBawah('senang')], balon: [{ t: 0.6, sampai: 13, teks: 'Ring, ring! Say hi!' }, { t: 13.5, teks: 'Romaji is fine too!' }],
    efek: [[0.1, 'pop']] },
  { id: 'tut-16-naskah', adegan: 'Mission 8: good to know', nomor: 8, hadiah: 'Star 8!', durasi: 9, ekor: 2.8, latar: 'malam', musik: 'C',
    judul: [b(120, k('Good to know!', 0.15, 'stiker'))],
    khusus: 'orangtua', opsi: { isi: ['Scripted buddy,<br>not a real person', 'Kid mode:<br>you type', 'No microphone'], waktu: [0.6, 3.0, 4.6] },
    momo: [{ suasana: 'senang', x: 500, y: 1595, lebar: 190, lambai: true }],
    efek: [[0.6, 'ting'], [3.0, 'ting'], [4.6, 'ting']] },
  { id: 'tut-17-pasang', adegan: 'Mission 9: home screen', nomor: 9, hadiah: 'Star 9!', durasi: 18, ekor: 3, latar: 'langit', musik: 'B',
    judul: [b(116, k('Ask a', 0.15), k('grown-up!', 0.3, 'stiker')), b(80, k('Save a backup first', 2, 'ungu', { sampai: 9.6 }), k('iPhone: use Safari', 9.6, 'ungu'))],
    layar: [
      ketuk('profil', 'simpan', 0, 5.0, 'Save backup', DEKAT(1.7)),
      seg('pasang', 'petunjuk+1.2', 'petunjuk+5', 4.6, zoom(1.75, 230), { label: 'How to install' }),
    ],
    layarSampai: 9.6, khusus: 'pasang',
    opsi: { isi: ['Profile: save<br>a backup', 'Safari: tap<br>Share', 'Add to Home<br>Screen'], waktu: [9.6, 10.8, 12.2], ikon: 13.6 },
    momo: [momoBawah('senang', { sampai: 9.6 })],
    efek: [[0.1, 'pop'], [9.6, 'wus'], [10.8, 'pop'], [12.2, 'pop'], [13.6, 'ting']] },
  { id: 'tut-18-selesai', adegan: 'All done', durasi: 11, ekor: 2.4, latar: 'permen', musik: 'B',
    judul: [b(160, k('9 stars!', 0.15, 'stiker')), b(110, k('You did it!', 1.0, 'putih', { sampai: 6 }), k('Come play again!', 6))],
    khusus: 'akhir', opsi: { aktif: 0, selesai: 9, ganti: 6 },
    momo: [{ suasana: 'senang', x: 500, y: 1540, lebar: 320, lambai: true, lompat: [6.4, 8.4], dari: 6, sambung: true }],
    efek: [[0.2, 'wah'], [0.6, 'bintang'], [6, 'wus'], [6.4, 'boing'], [8.4, 'bintang']] },
].map((a) => ({ ...a, minimum: a.durasi }));
