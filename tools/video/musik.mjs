// Lagu latar video promosi, dibuat sendiri dengan hitungan (tanpa unduhan dan tanpa contoh suara pihak lain):
// pad lembut, bas, petikan naik-turun, melodi lonceng pendek, dan kocokan halus, plus bunyi "wus" untuk pergantian
// adegan. Hasilnya dua kanal (kiri, kanan) angka -1..1 pada 44,1 kHz. Selalu sama setiap dibuat.

export const LAJU = 44100;
const KETUKAN = 60 / 96; // 96 ketukan per menit
const BIRAMA = KETUKAN * 4;

const hz = (midi) => 440 * 2 ** ((midi - 69) / 12);

/** Akor per birama (nada MIDI): C - G/B - Am - F, lalu C - Em - F - G supaya tidak monoton. */
const AKOR = [
  { bas: 36, nada: [60, 64, 67, 72] }, { bas: 35, nada: [59, 62, 67, 71] },
  { bas: 33, nada: [57, 60, 64, 69] }, { bas: 29, nada: [57, 60, 65, 69] },
  { bas: 36, nada: [60, 64, 67, 72] }, { bas: 28, nada: [59, 64, 67, 71] },
  { bas: 29, nada: [57, 60, 65, 69] }, { bas: 31, nada: [59, 62, 67, 74] },
];

/** Melodi lonceng (dua birama): [ketukan ke-, nada]. Tangga nada pentatonik. */
const MELODI = [[0, 76], [1.5, 79], [2, 81], [3, 79], [4, 76], [5.5, 74], [6, 72], [7, 74]];

/** Menambah satu nada ke campuran. `bentuk(fase, t)` -1..1, `amplop(t)` 0..1; `geser` -1 (kiri) sampai 1 (kanan). */
function nada(campur, mulai, lama, frekuensi, keras, amplop, bentuk, geser = 0) {
  const awal = Math.max(0, Math.round(mulai * LAJU));
  const n = Math.round(lama * LAJU);
  const kiri = keras * Math.sqrt((1 - geser) / 2);
  const kanan = keras * Math.sqrt((1 + geser) / 2);
  for (let i = 0; i < n && awal + i < campur[0].length; i += 1) {
    const t = i / LAJU;
    const v = bentuk(2 * Math.PI * frekuensi * t, t) * amplop(t);
    campur[0][awal + i] += v * kiri;
    campur[1][awal + i] += v * kanan;
  }
}

const amplopPad = (lama) => (t) => Math.min(1, t / 0.5) * Math.min(1, Math.max(0, (lama - t) / 0.7));
const amplopPetik = (pudar) => (t) => Math.min(1, t / 0.006) * Math.exp(-t / pudar);
const bentukPad = (f) => 0.7 * Math.sin(f) + 0.18 * Math.sin(2 * f) + 0.25 * Math.sin(f * 1.003);
const bentukPetik = (f, t) => Math.sin(f) + 0.35 * Math.sin(2 * f) * Math.exp(-t / 0.1) + 0.12 * Math.sin(3 * f) * Math.exp(-t / 0.05);
const bentukLonceng = (f, t) => Math.sin(f) + 0.28 * Math.sin(f * 2.76) * Math.exp(-t / 0.12);

/** Pembangkit angka acak yang hasilnya selalu sama. */
function acak(benih) {
  let x = benih;
  return () => { x = (x * 1103515245 + 12345) % 2147483648; return x / 1073741824 - 1; };
}

/** Desis pendek (kocokan). */
function kocok(campur, mulai, keras, geser) {
  const r = acak(Math.round(mulai * 1000) + 7);
  let lalu = 0;
  nada(campur, mulai, 0.09, 0, keras, (t) => Math.min(1, t / 0.004) * Math.exp(-t / 0.022), () => { const x = r(); const y = x - lalu; lalu = x; return y; }, geser);
}

/** Bunyi "wus" lembut: desis yang disaring, naik lalu turun. Dipakai saat adegan berganti. */
export function wus(campur, mulai, keras = 0.1) {
  const r = acak(Math.round(mulai * 997) + 3);
  const lama = 0.55;
  let halus = 0;
  nada(campur, mulai, lama, 0, keras, (t) => Math.sin(Math.PI * t / lama) ** 2, (_, t) => {
    const k = 0.04 + 0.22 * Math.sin(Math.PI * t / lama);
    halus += k * (r() - halus);
    return halus * 3;
  }, 0);
}

/** Lagu latar sepanjang `durasi` detik; `ramaiDari` = saat kocokan dan melodi mulai, `ramaiSampai` = saat berhenti. */
export function buatMusik(durasi, { ramaiDari = BIRAMA * 2, ramaiSampai = durasi - 6 } = {}) {
  const n = Math.round(durasi * LAJU);
  const campur = [new Float32Array(n), new Float32Array(n)];
  // Birama terakhir yang penuh ditahan sebagai akor penutup.
  const penutup = Math.floor((durasi - 3.2) / BIRAMA);

  for (let b = 0; b < penutup; b += 1) {
    const awal = b * BIRAMA;
    const akor = AKOR[b % AKOR.length];
    for (const [i, m] of akor.nada.slice(0, 3).entries()) {
      nada(campur, awal, BIRAMA + 0.5, hz(m), 0.05, amplopPad(BIRAMA + 0.5), bentukPad, (i - 1) * 0.5);
    }
    for (const k of [0, 2]) nada(campur, awal + k * KETUKAN, KETUKAN * 1.8, hz(akor.bas + 12), 0.12, amplopPetik(0.7), (f) => Math.sin(f) + 0.2 * Math.sin(2 * f));
    // Petikan: delapan nada per birama, naik lalu turun.
    for (const [i, j] of [0, 1, 2, 3, 2, 1, 2, 1].entries()) {
      nada(campur, awal + i * KETUKAN / 2, 0.7, hz(akor.nada[j]), i % 4 === 0 ? 0.085 : 0.06, amplopPetik(0.22), bentukPetik, i % 2 ? 0.35 : -0.35);
    }
    if (awal >= ramaiDari && awal < ramaiSampai) {
      for (let i = 0; i < 8; i += 1) kocok(campur, awal + i * KETUKAN / 2, i % 2 ? 0.035 : 0.014, i % 2 ? 0.2 : -0.2);
      for (const k of [0, 2]) nada(campur, awal + k * KETUKAN, 0.25, 0, 0.1, amplopPetik(0.07), (_, t) => Math.sin(2 * Math.PI * (48 * t + 3 * (1 - Math.exp(-t * 30)))));
    }
  }
  // Melodi lonceng: tiap empat birama, selama dua birama.
  for (let b = 0; b < penutup; b += 4) {
    if (b * BIRAMA < ramaiDari) continue;
    for (const [k, m] of MELODI) nada(campur, b * BIRAMA + k * KETUKAN, 1.2, hz(m), 0.05, amplopPetik(0.4), bentukLonceng, 0.15);
  }
  // Akor penutup.
  const akhir = penutup * BIRAMA;
  for (const [i, m] of [48, 60, 64, 67, 72].entries()) {
    nada(campur, akhir + i * 0.07, durasi - akhir, hz(m), 0.07, (t) => Math.min(1, t / 0.02) * Math.exp(-t / 1.8), bentukPetik, (i - 2) * 0.25);
  }
  nada(campur, akhir + 0.45, 2, hz(84), 0.04, amplopPetik(0.7), bentukLonceng, 0.2);

  // Gema tipis supaya tidak kering.
  const tunda = Math.round(KETUKAN * 0.75 * LAJU);
  for (let i = tunda; i < n; i += 1) {
    campur[0][i] += campur[1][i - tunda] * 0.16;
    campur[1][i] += campur[0][i - tunda] * 0.16;
  }
  // Masuk dan keluar perlahan.
  for (let i = 0; i < n; i += 1) {
    const k = Math.min(1, i / LAJU / 0.8, (n - i) / LAJU / 1.2);
    campur[0][i] *= k;
    campur[1][i] *= k;
  }
  return campur;
}

/** WAV PCM 16-bit dua kanal; puncaknya disamakan ke `puncak` supaya tidak pernah pecah. */
export function keWav([kiri, kanan], puncak = 0.7) {
  let maks = 0;
  for (let i = 0; i < kiri.length; i += 1) maks = Math.max(maks, Math.abs(kiri[i]), Math.abs(kanan[i]));
  const k = maks > 0 ? puncak / maks : 0;
  const data = new Int16Array(kiri.length * 2);
  for (let i = 0; i < kiri.length; i += 1) {
    data[2 * i] = Math.round(kiri[i] * k * 32767);
    data[2 * i + 1] = Math.round(kanan[i] * k * 32767);
  }
  const kepala = Buffer.alloc(44);
  kepala.write('RIFF'); kepala.writeUInt32LE(36 + data.byteLength, 4); kepala.write('WAVEfmt ', 8); kepala.writeUInt32LE(16, 16);
  kepala.writeUInt16LE(1, 20); kepala.writeUInt16LE(2, 22); kepala.writeUInt32LE(LAJU, 24); kepala.writeUInt32LE(LAJU * 4, 28);
  kepala.writeUInt16LE(4, 32); kepala.writeUInt16LE(16, 34); kepala.write('data', 36); kepala.writeUInt32LE(data.byteLength, 40);
  return Buffer.concat([kepala, Buffer.from(data.buffer)]);
}
