// Lagu dan efek suara video gaya TikTok, dibuat sendiri dengan hitungan (tanpa unduhan dan tanpa contoh suara pihak
// lain): ketukan 120 per menit (kick, tepuk, hi-hat, bas, petikan akor, melodi pendek) plus efek pop, tik, ting,
// wus, buzz, dan boing. Dua kanal angka -1..1 pada 44,1 kHz; hasilnya selalu sama.
import { LAJU } from './musik.mjs';

const KETUK = 0.5; // detik per ketukan (120 per menit), jadi potongan kelipatan 0,5 detik jatuh di ketukan
const hz = (midi) => 440 * 2 ** ((midi - 69) / 12);
const TAU = 2 * Math.PI;

/** Menambah bunyi `gelombang(t)` (-1..1) selama `lama` detik mulai `mulai`; `geser` -1 kiri .. 1 kanan. */
export function tambah(campur, mulai, lama, keras, gelombang, geser = 0) {
  const awal = Math.max(0, Math.round(mulai * LAJU));
  const kiri = keras * Math.sqrt((1 - geser) / 2);
  const kanan = keras * Math.sqrt((1 + geser) / 2);
  const n = Math.round(lama * LAJU);
  for (let i = 0; i < n && awal + i < campur[0].length; i += 1) {
    const t = i / LAJU;
    // Ujungnya dilandaikan supaya tidak berbunyi "klik".
    const v = gelombang(t) * Math.min(1, t / 0.002, (lama - t) / 0.01);
    campur[0][awal + i] += v * kiri;
    campur[1][awal + i] += v * kanan;
  }
}

/** Desis acak yang hasilnya selalu sama. */
export function desis(benih) {
  let x = benih;
  return () => { x = (x * 1103515245 + 12345) % 2147483648; return x / 1073741824 - 1; };
}

/** Fase gelombang yang frekuensinya turun/naik dari `a` ke `b` dengan tetapan waktu `tau`. */
const luncur = (t, a, b, tau) => TAU * (b * t + (a - b) * tau * (1 - Math.exp(-t / tau)));

const kick = (c, t, keras = 0.62) => tambah(c, t, 0.28, keras, (u) => Math.sin(luncur(u, 150, 48, 0.035)) * Math.exp(-u / 0.11));
function tepuk(c, t) {
  const r = desis(Math.round(t * 1000) + 11);
  let lalu = 0;
  tambah(c, t, 0.2, 0.2, (u) => { const x = r(); const y = x - 0.6 * lalu; lalu = x; return y * (Math.exp(-u / 0.06) + (u < 0.03 ? Math.sin(u * 600) ** 2 : 0)); });
}
function hihat(c, t, keras, lama = 0.025) {
  const r = desis(Math.round(t * 1000) + 5);
  let lalu = 0;
  tambah(c, t, lama * 4, keras, (u) => { const x = r(); const y = x - lalu; lalu = x; return y * Math.exp(-u / lama); }, 0.25);
}
const bas = (c, t, midi, lama) => tambah(c, t, lama, 0.24, (u) => {
  const f = TAU * hz(midi) * u;
  return (Math.sin(f) + 0.45 * Math.sin(2 * f) + 0.2 * Math.sin(3 * f)) * Math.exp(-u / 0.3);
});
/** Petikan akor cerah (gelombang kotak dilembutkan). */
function akor(c, t, nada, keras) {
  nada.forEach((m, i) => tambah(c, t + i * 0.008, 0.3, keras, (u) => {
    const f = TAU * hz(m) * u;
    return (Math.sin(f) + 0.3 * Math.sin(3 * f) + 0.15 * Math.sin(5 * f)) * Math.exp(-u / 0.09);
  }, (i - 1) * 0.5));
}
const lead = (c, t, midi, lama, keras) => tambah(c, t, lama, keras, (u) => {
  const f = TAU * hz(midi) * u + 0.6 * Math.sin(TAU * 6 * u) * Math.min(1, u * 4);
  return (Math.sin(f) + 0.25 * Math.sin(2 * f) + 0.12 * Math.sin(4 * f) * Math.exp(-u / 0.08)) * Math.exp(-u / 0.28);
}, -0.15);

/** C - G - Am - F, satu akor per birama. */
const AKOR = [
  { bas: 36, nada: [64, 67, 72] }, { bas: 31, nada: [62, 67, 71] },
  { bas: 33, nada: [64, 69, 72] }, { bas: 29, nada: [65, 69, 72] },
];
/** Melodi dua birama: [ketukan ke-, nada, lama dalam ketukan]. */
const MELODI = [
  [[0, 76, 0.5], [0.5, 79, 0.5], [1.5, 84, 1], [3, 83, 0.5], [3.5, 79, 0.5]],
  [[4, 81, 0.5], [4.5, 84, 0.5], [5, 81, 0.5], [6, 79, 1], [7, 76, 0.5], [7.5, 74, 0.5]],
];

/**
 * Lagu sepanjang `durasi` detik. `penuhDari` = saat kick, tepuk, dan bas masuk (sebelumnya hanya petikan dan hi-hat,
 * memberi ruang untuk hitungan mundur). Setengah detik terakhir memudar.
 */
export function buatKetukan(durasi, { penuhDari = 0 } = {}) {
  const n = Math.round(durasi * LAJU);
  const c = [new Float32Array(n), new Float32Array(n)];
  const akhir = durasi - 1;
  for (let k = 0; k * KETUK < akhir - 0.001; k += 1) {
    const t = k * KETUK;
    const a = AKOR[Math.floor(k / 4) % AKOR.length];
    const diBirama = k % 4;
    const penuh = t >= penuhDari - 0.001;
    hihat(c, t + KETUK / 2, penuh ? 0.11 : 0.05, 0.03);
    hihat(c, t, 0.035);
    if (penuh) {
      kick(c, t);
      if (diBirama === 1 || diBirama === 3) tepuk(c, t);
      bas(c, t, a.bas + 12, 0.24);
      bas(c, t + KETUK / 2, a.bas + 24, 0.2);
      hihat(c, t + KETUK * 0.75, 0.04);
    }
    // Sebelum ketukan penuh tetap ada detak pelan, supaya dua detik pertama tidak terdengar sepi.
    if (!penuh) {
      kick(c, t, 0.36);
      bas(c, t + KETUK / 2, a.bas + 24, 0.2);
    }
    akor(c, t + KETUK / 2, a.nada, penuh ? 0.075 : 0.16);
    if (penuh && diBirama === 2) akor(c, t + KETUK * 0.75, a.nada, 0.05);
  }
  // Melodi: tiap dua birama, bergantian frasa.
  for (let b = 0; b * 4 * KETUK < akhir; b += 2) {
    const frasa = MELODI[(b / 2) % MELODI.length];
    for (const [k, m, lama] of frasa) {
      const t = b * 4 * KETUK + (k % 8) * KETUK;
      if (t >= penuhDari && t < akhir) lead(c, t, m, lama * KETUK + 0.15, 0.085);
    }
  }
  // Penutup: satu hentakan akor.
  kick(c, akhir);
  akor(c, akhir, [60, 67, 72, 76], 0.13);
  lead(c, akhir, 84, 0.9, 0.12);
  for (let i = 0; i < n; i += 1) {
    const k = Math.min(1, (n - i) / LAJU / 0.4);
    c[0][i] *= k;
    c[1][i] *= k;
  }
  return c;
}

/** Efek suara menurut nama. */
export const EFEK = {
  pop: (c, t) => tambah(c, t, 0.12, 0.42, (u) => Math.sin(luncur(u, 260, 900, 0.03)) * Math.exp(-u / 0.035)),
  tik: (c, t) => tambah(c, t, 0.09, 0.5, (u) => (Math.sin(TAU * 1500 * u) + 0.5 * Math.sin(TAU * 2900 * u)) * Math.exp(-u / 0.018)),
  ting: (c, t) => [[1318.5, 0], [1760, 0.09]].forEach(([f, d]) => tambah(c, t + d, 0.6, 0.3, (u) => (Math.sin(TAU * f * u) + 0.3 * Math.sin(TAU * f * 2.76 * u) * Math.exp(-u / 0.06)) * Math.exp(-u / 0.18), 0.1)),
  wus: (c, t) => {
    const r = desis(Math.round(t * 997) + 3);
    let halus = 0;
    tambah(c, t, 0.26, 0.4, (u) => { halus += (0.05 + 0.5 * (u / 0.26)) * (r() - halus); return halus * 1.6 * Math.sin(Math.PI * u / 0.26) ** 2; });
  },
  buzz: (c, t) => [0, 0.16].forEach((d) => tambah(c, t + d, 0.13, 0.24, (u) => Math.sign(Math.sin(TAU * 130 * u)) * 0.6 + Math.sin(TAU * 196 * u) * 0.4)),
  boing: (c, t) => tambah(c, t, 0.4, 0.34, (u) => Math.sin(TAU * 330 * u + 9 * Math.exp(-u / 0.2) * Math.sin(TAU * 11 * u)) * Math.exp(-u / 0.14)),
  wah: (c, t) => [[72, 0], [76, 0.07], [79, 0.14], [84, 0.21]].forEach(([m, d]) => lead(c, t + d, m, 0.45, 0.22)),
};
