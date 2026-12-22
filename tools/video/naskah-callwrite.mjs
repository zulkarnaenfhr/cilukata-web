// Naskah video promosi "Video Call + menulis" (tegak 1080x1920, 40-55 detik). Sekitar empat perlima durasinya untuk dua
// fitur itu (adegan bertanda `fitur`). Narasi di narasi-callwrite.json, digambar panggung-anak.html dengan tambahan
// panggung-callwrite.js, rekaman layar dari rekam-callwrite.mjs.

const k = (isi, t = 0.1, gaya) => ({ isi, t, gaya });
/** Judul dua baris: baris biasa lalu baris stiker. */
const judul = (atas, bawah, t = 0) => [{ ukuran: 100, kata: [k(atas, t)] }, { ukuran: 124, kata: [k(bawah, t + 0.15, 'stiker')] }];
/** Judul dengan stiker yang berganti mengikuti layar; `tahap` = [detik naskah, teks]. */
const judulGanti = (atas, tahap) => [{ ukuran: 100, kata: [k(atas, 0)] },
  { ukuran: 124, ganti: true, kata: tahap.map(([t, isi], i) => ({ ...k(isi, t, 'stiker'), sampai: tahap[i + 1]?.[0] })) }];
/** Kamera: perbesaran `s` (video px per px layar HP), berpusat di ketinggian `fy` layar. */
const z = (s, fy) => ({ s, fy });
const seg = (klip, dari, sampai, durasi, kamera, lain = {}) => ({ klip, dari, sampai, durasi, kamera, ...lain });
const momo = (suasana = 'biasa', lain = {}) => ({ suasana, x: 135, y: 1578, lebar: 125, ...lain });
/** `x` digeser ke kanan hanya bila Momo berdiri di kiri bawah. */
const chip = (teks, t = 0.3, x = 500) => ({ teks, t, x, y: 1466 });

/** Jendela layar rekaman yang lebih besar daripada video sebelumnya, di dalam zona aman Story. */
const JENDELA = { cx: 500, cy: 985, lebar: 850, tinggi: 880, tepi: 13 };
const adegan = (a) => ({ ekor: 0.35, minimum: a.durasi, jendela: JENDELA, opsi: { tinggiJudul: 270 }, momo: [], ...a });

/**
 * Zoom yang sering dipakai pada layar telepon (tinggi 600, direkam lebih pendek): kartu ucapan dan balasan (atas),
 * tombol jawab (bawah). 2.18 = selebar layar penuh.
 */
const ATAS = z(2.18, 200);
const BALASAN = z(2.18, 200);
const BAWAH = z(2.18, 600);

export const CALLWRITE = [
  // Kait: judul, Momo, dan tombol jawab sudah tampil di bingkai pertama.
  adegan({ id: 'cw-01-hook', adegan: 'Momo is calling', durasi: 2.6, ekor: 0.25, latar: 'langit', musik: 'B',
    judul: judul('Momo is', 'calling!', -0.6), khusus: 'deringan', chip: chip('Talk to Momo. Then write!', 1.1),
    efek: [[0.02, 'dering'], [1.3, 'boing']] }),
  adegan({ id: 'cw-02-pick', adegan: 'Pick a friend', fitur: 'call', durasi: 3.4, latar: 'permen', musik: 'A',
    judul: judul('Video Call:', 'Pick a friend'),
    layar: [
      seg('cwPilih', 'hub', 'dipilih', 1.2, z(2.18, 330)),
      seg('cwPilih', 'dipilih', 'dering', 1.0, z(2.18, 440)),
      seg('cwPilih', 'dering', 'akhirDering', 1.2, z(2.1, 295)),
    ],
    efek: [[2.25, 'dering']] }),
  adegan({ id: 'cw-03-say', adegan: 'Momo speaks', fitur: 'call', durasi: 3.8, latar: 'langit', musik: 'C',
    judul: judul('Momo talks', 'first!'), chip: chip('Scripted buddy, not a real person'),
    layar: [
      seg('cwMik', 'bicara', 'bicara+1.2', 1.3, ATAS),
      seg('cwMik', 'bicara+1.2', 'bicara+1.9', 2.5, z(2.35, 180)),
    ],
    efek: [[0.1, 'pop']] }),
  adegan({ id: 'cw-04-mic', adegan: 'Grown-up mode: speak', fitur: 'call', durasi: 5.4, latar: 'malam', musik: 'C',
    judul: judulGanti('Grown-up mode:', [[0, 'Tap!'], [1.0, 'Wait...'], [2.4, 'Listening!'], [3.7, 'Got it!']]), chip: chip('Voice recognized by your browser'),
    layar: [
      seg('cwMik', 'mik-0.5', 'tunggu', 1.0, BAWAH),
      seg('cwMik', 'tunggu+0.2', 'dengar-0.2', 1.4, BAWAH),
      seg('cwMik', 'dengar+0.1', 'terdengar-0.2', 1.3, BAWAH),
      seg('cwMik', 'terdengar+0.1', 'terdengar+1.8', 1.7, BAWAH),
    ],
    efek: [[1.0, 'pop'], [2.45, 'ting']] }),
  adegan({ id: 'cw-05-reply', adegan: 'Momo replies', fitur: 'call', durasi: 2.8, latar: 'permen', musik: 'A',
    judul: judul('Momo', 'replies!'), chip: chip('Word meanings: Indonesian for now'),
    layar: [seg('cwMik', 'terkirim+0.2', 'akhir', 2.8, BALASAN, { suara: true })],
    efek: [[0.05, 'ting']] }),
  adegan({ id: 'cw-06-type', adegan: 'Kid mode: type', fitur: 'call', durasi: 4.0, latar: 'hutan', musik: 'B',
    judul: judul('Kid mode:', 'Type it!'), chip: chip('Kid mode: type only, no microphone'),
    layar: [
      seg('cwKetik', 'ketik+0.3', 'kirim', 2.0, BAWAH),
      seg('cwKetik', 'kirim', 'terkirim', 0.7, BAWAH),
      seg('cwKetik', 'terkirim+0.2', 'akhir', 1.3, BALASAN, { suara: true }),
    ],
    efek: [[2.6, 'pop']] }),
  adegan({ id: 'cw-07-oops', adegan: 'Friendly correction', fitur: 'call', durasi: 4.0, latar: 'peta', musik: 'pikir',
    judul: judul('Wrong? No worries!', 'Friendly hint'),
    layar: [
      seg('cwSalah', 'ketik+0.2', 'koreksi', 1.5, BAWAH),
      seg('cwSalah', 'koreksi+1.2', 'bantuan-0.1', 2.5, z(2.35, 210), { sorot: { x: 18, y: 90, w: 354, h: 62 } }),
    ],
    momo: [momo('kaget', { sampai: 2.0 }), momo('senang', { dari: 2.0, sambung: true })],
    efek: [[1.55, 'buzz'], [2.1, 'ting']] }),
  adegan({ id: 'cw-08-help', adegan: 'Help', fitur: 'call', durasi: 3.4, latar: 'laut', musik: 'A',
    judul: judul('Stuck?', 'Tap Help!'), chip: chip('See an example answer'),
    layar: [
      seg('cwSalah', 'bantuan', 'panel', 0.9, BAWAH),
      seg('cwSalah', 'panel', 'pakai', 1.6, BAWAH),
      seg('cwSalah', 'pakai+0.2', 'akhir', 0.9, BALASAN, { suara: true }),
    ],
    efek: [[0.7, 'pop']] }),
  adegan({ id: 'cw-09-xp', adegan: 'Call summary', fitur: 'call', durasi: 2.8, latar: 'permen', musik: 'B',
    judul: judul('Call done!', '+9 XP!'),
    layar: [seg('cwRingkasan', 'ringkasan', 'akhir', 2.8, z(2.18, 200), { suara: true })],
    momo: [momo('senang', { x: 500, lebar: 135, lompat: [0.4, 1.4] })],
    efek: [[0.1, 'bintang']] }),
  adegan({ id: 'cw-10-watch', adegan: 'Write: watch', fitur: 'write', durasi: 3.8, latar: 'hutan', musik: 'A',
    judul: judul('Now write it!', '1. Watch'), chip: chip('Chinese Hanzi: stroke order'),
    layar: [seg('cwLihat', 'mulai', 'selesai+0.6', 3.8, z(2.2, 362))],
    efek: [[0.1, 'wah']] }),
  adegan({ id: 'cw-11-trace', adegan: 'Write: trace', fitur: 'write', durasi: 4.0, latar: 'peta', musik: 'B',
    judul: judul('With your finger:', '2. Trace'), chip: chip('One stroke at a time'),
    layar: [seg('cwJiplak', 'mulai', 'selesai+0.8', 4.0, z(2.5, 400), { suara: true })],
    efek: [[0.1, 'pop']] }),
  adegan({ id: 'cw-12-red', adegan: 'Write: wrong stroke', fitur: 'write', durasi: 4.4, latar: 'laut', musik: 'pikir',
    judul: judul('Wrong order?', 'It turns red!'), chip: chip('Japanese kana too', 0.3, 565),
    layar: [
      seg('cwMerah', 'mulai', 'merah-0.15', 1.1, z(2.5, 385)),
      seg('cwMerah', 'merah-0.12', 'merah-0.1', 1.1, z(2.5, 385)),
      seg('cwMerah', 'benar', 'selesai+0.8', 2.2, z(2.5, 385), { suara: true }),
    ],
    momo: [momo('kaget', { sampai: 2.3 }), momo('senang', { dari: 2.3, sambung: true, lompat: [3.8] })],
    efek: [[1.15, 'buzz']] }),
  adegan({ id: 'cw-13-memory', adegan: 'Write: from memory', fitur: 'write', durasi: 4.0, latar: 'malam', musik: 'C',
    judul: judul('No peeking!', '3. From memory'), chip: chip('Japanese kanji, too'),
    layar: [seg('cwIngat', 'mulai', 'selesai+1', 4.0, z(2.6, 376), { suara: true })],
    efek: [[0.1, 'pop'], [3.4, 'bintang']] }),
  adegan({ id: 'cw-14-end', adegan: 'Tap the link', durasi: 4.4, ekor: 1, latar: 'permen', musik: 'B',
    judul: judul('Call it.', 'Write it!'), khusus: 'akhirCW',
    efek: [[0.1, 'wah'], [0.5, 'pop'], [1.6, 'boing'], [2.8, 'bintang']] }),
];
