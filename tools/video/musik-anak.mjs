// Lagu anak dan efek suara untuk video versi 3, dibuat sendiri dengan hitungan (tanpa unduhan dan tanpa contoh suara
// pihak lain). 112 ketukan per menit: marimba, lonceng, ukulele, suling, bas, dan perkusi, dengan bagian yang berbeda
// (A bait, B seru, pikir untuk tebak-tebakan, C lembut) serta jingle pembuka dan penutup. Hasilnya selalu sama.
import { LAJU } from './musik.mjs';
import { EFEK, desis, tambah } from './musik-tiktok.mjs';

export const KETUK = 60 / 112;
export const BIRAMA = KETUK * 4;
const hz = (midi) => 440 * 2 ** ((midi - 69) / 12);
const TAU = 2 * Math.PI;

const marimba = (c, t, m, keras = 0.13, geser = 0) => tambah(c, t, 0.5, keras, (u) => {
  const f = TAU * hz(m) * u;
  return Math.sin(f) * Math.exp(-u / 0.16) + 0.35 * Math.sin(4 * f) * Math.exp(-u / 0.025);
}, geser);
const lonceng = (c, t, m, keras = 0.08, geser = 0.2) => tambah(c, t, 0.9, keras, (u) => {
  const f = TAU * hz(m) * u;
  return (Math.sin(f) + 0.3 * Math.sin(2.76 * f) * Math.exp(-u / 0.1)) * Math.exp(-u / 0.3);
}, geser);
const suling = (c, t, m, lama, keras = 0.09) => tambah(c, t, lama, keras, (u) => {
  const f = TAU * hz(m) * u + 0.5 * Math.sin(TAU * 5.5 * u) * Math.min(1, u * 3);
  return (Math.sin(f) + 0.12 * Math.sin(2 * f)) * Math.min(1, u / 0.03) * Math.min(1, (lama - u) / 0.08);
}, -0.2);
/** Genjrengan ukulele: nada berurutan cepat. */
const ukulele = (c, t, nada, keras = 0.05) => nada.forEach((m, i) => tambah(c, t + i * 0.014, 0.32, keras, (u) => {
  const f = TAU * hz(m) * u;
  return (Math.sin(f) + 0.4 * Math.sin(2 * f) + 0.2 * Math.sin(3 * f)) * Math.exp(-u / 0.1);
}, (i - 1.5) * 0.3));
const bas = (c, t, m, keras = 0.2) => tambah(c, t, 0.42, keras, (u) => {
  const f = TAU * hz(m) * u;
  return (Math.sin(f) + 0.35 * Math.sin(2 * f)) * Math.exp(-u / 0.22);
});
const pad = (c, t, nada, lama, keras = 0.028) => nada.forEach((m, i) => tambah(c, t, lama, keras, (u) => {
  const f = TAU * hz(m) * u;
  return (Math.sin(f) + 0.3 * Math.sin(f * 1.004)) * Math.min(1, u / 0.3) * Math.min(1, (lama - u) / 0.3);
}, (i - 1) * 0.6));
const kick = (c, t, keras = 0.34) => tambah(c, t, 0.24, keras, (u) => Math.sin(TAU * (52 * u + 4 * (1 - Math.exp(-u / 0.04)))) * Math.exp(-u / 0.09));
function derau(c, t, lama, keras, pudar, geser = 0, halus = 1) {
  const r = desis(Math.round(t * 1000) + 13);
  let lalu = 0;
  tambah(c, t, lama, keras, (u) => { const x = r(); const y = x - halus * lalu; lalu = x; return y * Math.exp(-u / pudar); }, geser);
}
const tepuk = (c, t) => { derau(c, t, 0.16, 0.09, 0.045, 0, 0.6); derau(c, t + 0.012, 0.12, 0.06, 0.035, 0.1, 0.6); };
const kocok = (c, t, keras = 0.03) => derau(c, t, 0.08, keras, 0.02, 0.35);
const kayu = (c, t, m, keras = 0.14) => tambah(c, t, 0.12, keras, (u) => Math.sin(TAU * hz(m) * u) * Math.exp(-u / 0.022), -0.25);

const C = { bas: 36, nada: [60, 64, 67, 72] }, F = { bas: 41, nada: [60, 65, 69, 72] }, Gm = { bas: 43, nada: [59, 62, 67, 71] };
const Am = { bas: 45, nada: [57, 60, 64, 69] }, Em = { bas: 40, nada: [59, 64, 67, 71] }, E = { bas: 40, nada: [56, 59, 64, 68] };

/** Tiap bagian: akor per birama (berulang) dan melodi empat birama [ketukan ke-, nada, lama]. */
const BAGIAN = {
  A: {
    akor: [C, F, Gm, C],
    melodi: [[0, 76], [1, 79], [2, 76], [2.5, 72], [4, 77], [5, 81], [6, 77], [8, 74], [8.5, 76], [9, 79], [10, 83], [11, 79], [12, 84], [13.5, 79], [14, 76]],
  },
  B: {
    akor: [F, Gm, Em, Am],
    melodi: [[0, 81, 1.5], [1.5, 84, 0.5], [2, 81, 1], [3, 77], [4, 83, 1.5], [5.5, 86, 0.5], [6, 83, 1], [7, 79], [8, 79, 1], [9, 83], [10, 88, 1.5], [12, 84, 1], [13, 81], [14, 76, 2]],
  },
  pikir: {
    akor: [Am, E, Am, E],
    melodi: [[0, 69], [1.5, 72], [2.5, 76], [4, 68], [5.5, 71], [6.5, 76], [8, 69], [9, 72], [10, 76], [11, 81], [12, 80], [13, 76], [14, 71]],
  },
  C: {
    akor: [F, C, Gm, Am],
    melodi: [[0, 81], [2, 84], [4, 79], [6, 76], [8, 74], [10, 79], [12, 76], [14, 72]],
  },
};

function birama(c, t, nama, ke) {
  const { akor, melodi } = BAGIAN[nama];
  const a = akor[ke % akor.length];
  for (let k = 0; k < 4; k += 1) {
    const u = t + k * KETUK;
    if (nama === 'pikir') {
      kayu(c, u, k % 2 ? 84 : 89);
      if (k % 2 === 0) bas(c, u, a.bas, 0.16);
      else ukulele(c, u, a.nada.slice(0, 3), 0.028);
      continue;
    }
    if (nama === 'C') {
      if (k % 2 === 0) bas(c, u, a.bas, 0.14);
      marimba(c, u + KETUK / 2, a.nada[k % 4], 0.07, k % 2 ? 0.4 : -0.4);
      kocok(c, u + KETUK / 2, 0.016);
      continue;
    }
    if (k % 2 === 0) kick(c, u); else tepuk(c, u);
    bas(c, u, k === 2 ? a.bas + 7 : a.bas);
    if (k === 3) bas(c, u + KETUK / 2, a.bas + 4, 0.14);
    ukulele(c, u + KETUK / 2, a.nada, nama === 'B' ? 0.05 : 0.042);
    kocok(c, u, 0.018);
    kocok(c, u + KETUK / 2, 0.034);
    if (nama === 'B') { derau(c, u + KETUK * 0.75, 0.12, 0.035, 0.035, 0.5); kick(c, u + KETUK * 1.5 - KETUK, 0.1); }
  }
  if (nama === 'C') pad(c, t, a.nada.slice(0, 3), BIRAMA);
  // Melodi empat birama, dipotong per birama.
  const mulai = (ke % 4) * 4;
  for (const [k, m, lama = 0.5] of melodi) {
    if (k < mulai || k >= mulai + 4) continue;
    const u = t + (k - mulai) * KETUK;
    if (nama === 'B') { suling(c, u, m, lama * KETUK + 0.1); lonceng(c, u, m + 12, 0.028); }
    else if (nama === 'C') lonceng(c, u, m, 0.06);
    else marimba(c, u, m, nama === 'pikir' ? 0.11 : 0.14, 0.1);
  }
}

/** Jingle pembuka: naik-naik lalu "ta-da". */
function jinglePembuka(c) {
  [72, 76, 79, 84, 88, 91].forEach((m, i) => { marimba(c, i * KETUK / 2, m - 12, 0.13); lonceng(c, i * KETUK / 2, m, 0.07); });
  const t = KETUK * 3.5;
  for (const m of [60, 64, 67, 72, 76]) marimba(c, t, m, 0.09);
  lonceng(c, t, 96, 0.08);
  kick(c, t);
  derau(c, t, 0.7, 0.05, 0.2, 0, 0.9);
}

/** Jingle penutup: turun sebentar, naik lagi, lalu akor panjang. */
function jinglePenutup(c, t) {
  [79, 76, 72, 76, 79].forEach((m, i) => { marimba(c, t + i * KETUK / 2, m, 0.13); lonceng(c, t + i * KETUK / 2, m + 12, 0.05); });
  const u = t + KETUK * 2.75;
  for (const m of [48, 60, 64, 67, 72]) marimba(c, u, m, 0.1);
  [84, 88, 91, 96].forEach((m, i) => lonceng(c, u + i * 0.07, m, 0.1));
  pad(c, u, [60, 67, 76], 2.2, 0.05);
  kick(c, u);
  derau(c, u, 0.9, 0.06, 0.3, 0, 0.9);
}

/**
 * Lagu sepanjang `durasi` detik. `bagian` = [{ t, nama }] urut waktu: bagian lagu mengikuti adegan; pergantiannya
 * selalu jatuh di awal birama.
 */
export function buatLagu(durasi, bagian) {
  const n = Math.round(durasi * LAJU);
  const c = [new Float32Array(n), new Float32Array(n)];
  const akhir = durasi - 3.4;
  jinglePembuka(c);
  let lalu = null, ke = 0;
  for (let b = 1; (b + 1) * BIRAMA <= akhir + BIRAMA / 2; b += 1) {
    const t = b * BIRAMA;
    const nama = bagian.filter((x) => x.t <= t + BIRAMA / 2).at(-1)?.nama ?? 'A';
    ke = nama === lalu ? ke + 1 : 0;
    lalu = nama;
    birama(c, t, nama, ke);
  }
  jinglePenutup(c, Math.ceil((akhir - 0.2) / KETUK) * KETUK);
  // Gema tipis dan ujung yang memudar.
  const tunda = Math.round(KETUK * 0.75 * LAJU);
  for (let i = tunda; i < n; i += 1) {
    c[0][i] += c[1][i - tunda] * 0.13;
    c[1][i] += c[0][i - tunda] * 0.13;
  }
  for (let i = 0; i < n; i += 1) {
    const k = Math.min(1, (n - i) / LAJU / 0.5);
    c[0][i] *= k;
    c[1][i] *= k;
  }
  return c;
}

/** Efek suara: yang lama ditambah kilau bintang, peluit naik, dan hentakan lompat. */
export const EFEK_ANAK = {
  ...EFEK,
  bintang: (c, t) => [84, 88, 91, 96, 100].forEach((m, i) => lonceng(c, t + i * 0.065, m, 0.17, i % 2 ? 0.5 : -0.5)),
  naik: (c, t) => tambah(c, t, 0.45, 0.2, (u) => Math.sin(TAU * (380 * u + 900 * u * u)) * Math.min(1, u / 0.03) * Math.min(1, (0.45 - u) / 0.12)),
  // Nada dering: dua kali "tril-tril" bernada lonceng.
  dering: (c, t) => [0, 0.55].forEach((d) => [0, 1, 2, 3, 4, 5].forEach((i) => lonceng(c, t + d + i * 0.06, i % 2 ? 88 : 84, 0.13, i % 2 ? 0.4 : -0.4))),
  lompat: (c, t) => tambah(c, t, 0.22, 0.24, (u) => Math.sin(TAU * (220 * u + 700 * u * u)) * Math.exp(-u / 0.09)),
};
