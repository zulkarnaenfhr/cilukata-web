// Naskah video versi 4. PROMO_V4: promosi di bawah 1 menit (Instagram Story, Reels, TikTok) dengan subtitle menyala per
// kata. TUTORIAL_V4: tutorial lengkap, turunan TUTORIAL_ANAK ditambah masuk akun dan simpan ke layar utama.
// Narasi di narasi-v4.json; digambar panggung-anak.html (+ panggung-callwrite.js dan panggung-v4.js untuk promosi).
import { TUTORIAL_ANAK } from './naskah-anak.mjs';

const k = (isi, t = 0.1, gaya) => ({ isi, t, gaya });
const judul = (atas, bawah, t = -0.5) => [{ ukuran: 100, kata: [k(atas, t)] }, { ukuran: 128, kata: [k(bawah, t + 0.2, 'stiker')] }];
const z = (s, fy) => ({ s, fy });
const seg = (klip, dari, sampai, durasi, kamera, lain = {}) => ({ klip, dari, sampai, durasi, kamera, ...lain });
const ketuk = (klip, penanda, ke, durasi, kamera, lain = {}) => ({ klip, ketuk: [penanda, ke], durasi, kamera, ...lain });
const momo = (suasana, x, y, lebar, lain = {}) => ({ suasana, x, y, lebar, ...lain });
/** Catatan jujur di bawah layar, di atas subtitle. */
const chip = (teks, t = 0.3) => ({ teks, t, y: 1372 });
/** Jendela layar: di atas catatan dan subtitle, di dalam zona aman Story. */
const JENDELA = { cx: 500, cy: 945, lebar: 850, tinggi: 800, tepi: 13 };
const adegan = (a) => ({ ekor: 0.25, jendela: JENDELA, momo: [], ...a, opsi: { tinggiJudul: 265, ...a.opsi } });

/** Layar Video Call direkam 600 px tingginya: bagian bawah (tombol jawab) dan bagian atas (balasan). */
const BAWAH = z(2.0, 600);
const BALASAN = z(2.0, 200);

export const PROMO_V4 = [
  adegan({ id: 'p01', durasi: 3.4, minimum: 3.4, latar: 'malam', musik: 'pikir', judul: judul('Can you', 'read this?', -0.8),
    khusus: 'kuis', opsi: { kata: '你好', bahasa: 'Mandarin' }, efek: [[1.0, 'tik'], [1.75, 'tik'], [2.5, 'tik']] }),
  adegan({ id: 'p02', durasi: 4.0, minimum: 3.6, latar: 'permen', musik: 'B', judul: judul('You just', 'learned it!'),
    khusus: 'kuisJawab', opsi: { kata: '你好', baca: 'nǐ hǎo', arti: 'Hello!' },
    momo: [momo('senang', 500, 1445, 190, { lompat: [0.5, 1.7] })], efek: [[0.02, 'wah'], [0.15, 'ting'], [0.5, 'boing']] }),
  adegan({ id: 'p03', durasi: 3.0, minimum: 2.8, latar: 'langit', musik: 'B', judul: judul('Momo is', 'calling!'),
    khusus: 'deringan', efek: [[0.05, 'dering'], [1.4, 'dering']] }),
  adegan({ id: 'p04', durasi: 5.6, minimum: 5.4, latar: 'hutan', musik: 'B', judul: judul('Chat on', 'Video Call!'),
    chip: chip('Scripted buddy, not a real person'),
    layar: [
      seg('cwKetik', 'ketik+0.3', 'kirim', 2.8, BAWAH),
      seg('cwKetik', 'kirim', 'terkirim', 0.7, BAWAH),
      seg('cwKetik', 'terkirim+0.2', 'akhir', 2.1, BALASAN, { suara: true }),
    ], efek: [[3.5, 'pop']] }),
  adegan({ id: 'p05', durasi: 4.2, minimum: 4.0, latar: 'malam', musik: 'C', judul: judul('Or just', 'speak!'),
    chip: chip('Speaking: grown-up mode only'),
    layar: [
      seg('cwMik', 'mik-0.4', 'tunggu', 0.9, BAWAH),
      seg('cwMik', 'dengar+0.1', 'terdengar-0.2', 1.3, BAWAH),
      seg('cwMik', 'terdengar+0.1', 'terdengar+1.8', 1.0, BAWAH),
      seg('cwMik', 'terkirim+0.2', 'akhir', 1.0, BALASAN, { suara: true }),
    ], efek: [[0.9, 'pop'], [2.2, 'ting']] }),
  adegan({ id: 'p06', durasi: 4.6, minimum: 4.2, latar: 'peta', musik: 'pikir', judul: judul('Wrong?', 'No worries!'),
    layar: [
      seg('cwSalah', 'ketik+0.2', 'koreksi', 1.6, BAWAH),
      seg('cwSalah', 'koreksi+1.2', 'bantuan-0.1', 3.0, z(2.2, 205), { sorot: { x: 18, y: 90, w: 354, h: 62 } }),
    ], efek: [[1.65, 'buzz'], [2.3, 'ting']] }),
  adegan({ id: 'p07', durasi: 3.4, minimum: 3.2, latar: 'hutan', musik: 'A', judul: judul('Now', 'write it!'),
    chip: chip('Hanzi, kana, and kanji'),
    layar: [seg('cwLihat', 'mulai', 'selesai+0.4', 3.4, z(2.4, 386))], efek: [[0.05, 'wah']] }),
  adegan({ id: 'p08', durasi: 4.8, minimum: 4.4, latar: 'langit', musik: 'B', judul: judul('Use your', 'finger!'),
    layar: [
      seg('cwMerah', 'mulai', 'merah-0.15', 1.1, z(2.25, 378)),
      seg('cwMerah', 'merah-0.12', 'merah-0.1', 0.9, z(2.25, 378)),
      seg('cwMerah', 'benar', 'selesai+0.8', 2.8, z(2.25, 378), { suara: true }),
    ], efek: [[1.1, 'buzz'], [4.4, 'bintang']] }),
  adegan({ id: 'p09', durasi: 3.0, minimum: 2.8, latar: 'malam', musik: 'C', judul: judul('No', 'peeking!'),
    layar: [seg('cwIngat', 'mulai', 'selesai+1', 3.0, z(2.4, 368), { suara: true })], efek: [[2.6, 'bintang']] }),
  adegan({ id: 'p10', durasi: 3.6, minimum: 3.4, latar: 'permen', musik: 'B', judul: judul('Play', '& win XP!'),
    layar: [
      ketuk('pelajaran', 'dengar', 0, 1.3, z(1.9, 280)),
      ketuk('pelajaran', 'dengar', 1, 0.9, z(1.9, 780)),
      seg('pelajaran', 'hasil+0.1', 'hasil+2.1', 1.4, z(1.8, 320), { suara: true }),
    ] }),
  adegan({ id: 'p11', durasi: 3.6, minimum: 3.4, latar: 'peta', musik: 'A', judul: judul('3', 'languages!'),
    khusus: 'tigaLayar', gambar: { a: ['hpMandarin', 3], b: ['hpInggris', 3], c: ['hpJepang', 3] },
    efek: [[0.1, 'pop'], [0.35, 'pop'], [0.6, 'pop']] }),
  adegan({ id: 'p12', durasi: 4.0, minimum: 3.8, latar: 'langit', musik: 'C', judul: judul('Save it', 'like an app!'),
    khusus: 'layarUtama', efek: [[0.9, 'tik'], [1.3, 'naik'], [1.9, 'boing'], [2.1, 'bintang']] }),
  adegan({ id: 'p13', durasi: 4.6, minimum: 4.4, latar: 'malam', musik: 'C', judul: judul('Hey,', 'grown-ups!'),
    khusus: 'orangtua', opsi: { isi: ['Free to play', 'No ads', 'Grown-up signs in<br>with Google'], waktu: [0.5, 1.6, 2.7] },
    efek: [[0.5, 'ting'], [1.6, 'ting'], [2.7, 'ting']] }),
  adegan({ id: 'p14', durasi: 4.6, minimum: 4.6, ekor: 1.2, latar: 'permen', musik: 'B', judul: judul('Ready?', "Let's play!"),
    khusus: 'akhirV4', efek: [[0.05, 'wah'], [0.5, 'pop'], [1.6, 'boing'], [3.0, 'bintang']] }),
];

// ---------------------------------------------------------------- tutorial lengkap
const BUANG = new Set(['tut-05-teka-apel', 'tut-06-apel', 'tut-07-peta-tiga', 'tut-11-teka-anjing', 'tut-12-anjing', 'tut-13-peta-enam']);
const asli = Object.fromEntries(TUTORIAL_ANAK.map((a) => [a.id, a]));
const ubah = {
  'tut-02-buka': [
    { ...asli['tut-02-buka'], hadiah: undefined, ekor: 0.7, layar: [seg('masuk', 'awal', 'awal+1.4', 5.6, z(1.0, 420))],
      chip: { t: 1.2, teks: 'Open it in Safari or Chrome', y: 1500 } },
    { id: 'tut-02c-masuk', adegan: 'Mission 1: sign in', nomor: 1, hadiah: 'Star 1!', durasi: 9, ekor: 2.8, latar: 'hutan', musik: 'A',
      judul: [{ ukuran: 108, kata: [k('Ask a', 0.15)] }, { ukuran: 108, kata: [k('grown-up!', 0.3, 'stiker')] }],
      layar: [seg('masuk', 'awal', 'akhir', 9, z(1.7, 330), { label: 'Sign in with Google' })],
      chip: { t: 1.0, teks: 'Grown-ups: use your Google account', y: 1500 }, efek: [[0.1, 'pop']] },
  ],
  'tut-17-pasang': [
    { id: 'tut-17-pasang', adegan: 'Mission 9: home screen', nomor: 9, hadiah: 'Star 9!', durasi: 14, ekor: 3, latar: 'langit', musik: 'B',
      judul: [{ ukuran: 116, kata: [k('Save it', 0.15)] }, { ukuran: 116, kata: [k('like an app!', 0.3, 'stiker')] }],
      layar: [
        ketuk('pasangTombol', 'tombol', 0, 3.4, z(1.8, 540), { label: 'Tap here' }),
        seg('pasangTombol', 'langkah', 'akhir', 3.6, z(1.9, 610)),
      ],
      layarSampai: 7, khusus: 'pasang',
      opsi: { isi: ['Safari: tap<br>Share', 'Add to Home<br>Screen', 'Tap Add'], waktu: [7, 8.2, 9.4], ikon: 10.6 },
      efek: [[0.1, 'pop'], [7, 'wus'], [8.2, 'pop'], [9.4, 'pop'], [10.6, 'ting']] },
  ],
};
/** Tanpa jeda tebak-tebakan; adegan boleh lebih rapat daripada naskah asal, sampai 85%. */
export const TUTORIAL_V4 = TUTORIAL_ANAK.filter((a) => !BUANG.has(a.id))
  .flatMap((a) => ubah[a.id] ?? [a])
  .map((a) => ({ ...a, minimum: a.durasi * 0.85 }));
