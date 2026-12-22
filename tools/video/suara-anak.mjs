// Suara narasi video anak (versi 3): membaca WAV per adegan dari tools/video/suara/, menentukan lama adegan
// mengikuti panjang suara, dan menghitung seberapa kecil musik saat narator bicara.
// Bila berkas suara tidak ada, adegan memakai durasi naskah dan musik tetap penuh.
import fs from 'node:fs';
import path from 'node:path';

export const LAJU = 44100;
/** Jeda sebelum narasi mulai dan sesudah selesai (detik). Adegan boleh menentukan `ekor` sendiri. */
export const AWAL = 0.35;
export const EKOR = 0.7;

/** Membaca WAV (PCM 16/24/32-bit atau float 32/64-bit, kanal dan laju berapa pun) menjadi mono 44,1 kHz -1..1. */
export function bacaSuara(berkas) {
  const salah = (apa) => new Error(`Suara tidak terbaca (${apa}): ${berkas}`);
  const b = fs.readFileSync(berkas);
  if (b.length < 12 || b.toString('ascii', 0, 4) !== 'RIFF' || b.toString('ascii', 8, 12) !== 'WAVE') throw salah('bukan WAV');
  let format, data;
  for (let i = 12; i + 8 <= b.length;) {
    const nama = b.toString('ascii', i, i + 4);
    const ukuran = b.readUInt32LE(i + 4);
    const isi = b.subarray(i + 8, Math.min(b.length, i + 8 + ukuran));
    if (nama === 'fmt ') {
      let jenis = isi.readUInt16LE(0);
      if (jenis === 0xfffe) jenis = isi.readUInt16LE(24); // WAVE_FORMAT_EXTENSIBLE
      format = { jenis, kanal: isi.readUInt16LE(2), laju: isi.readUInt32LE(4), bit: isi.readUInt16LE(14) };
    }
    if (nama === 'data') data = isi;
    i += 8 + ukuran + (ukuran % 2);
  }
  if (!format || !data) throw salah('potongan fmt atau data tidak ada');
  const { jenis, kanal, laju, bit } = format;
  const baca = jenis === 1 && bit === 16 ? (p) => data.readInt16LE(p) / 32768
    : jenis === 1 && bit === 24 ? (p) => data.readIntLE(p, 3) / 8388608
      : jenis === 1 && bit === 32 ? (p) => data.readInt32LE(p) / 2147483648
        : jenis === 3 && bit === 32 ? (p) => data.readFloatLE(p)
          : jenis === 3 && bit === 64 ? (p) => data.readDoubleLE(p) : null;
  if (!baca) throw salah(`format ${jenis}/${bit} bit tidak dikenal`);
  const byte = bit / 8, n = Math.floor(data.length / (byte * kanal));
  if (!n) throw salah('kosong');
  const mono = new Float32Array(n);
  for (let i = 0; i < n; i += 1) {
    let jumlah = 0;
    for (let c = 0; c < kanal; c += 1) jumlah += baca((i * kanal + c) * byte);
    mono[i] = jumlah / kanal;
  }
  if (laju === LAJU) return mono;
  const hasil = new Float32Array(Math.round(n * LAJU / laju));
  for (let i = 0; i < hasil.length; i += 1) {
    const x = i * laju / LAJU, a = Math.floor(x), k = x - a;
    hasil[i] = mono[Math.min(a, n - 1)] * (1 - k) + mono[Math.min(a + 1, n - 1)] * k;
  }
  return hasil;
}

/**
 * Memeriksa satu WAV narasi terhadap kalimatnya: tidak hening, tidak terlalu pendek untuk jumlah katanya, dan
 * ujungnya sudah reda (tidak terpotong di tengah bunyi). `salah` kosong berarti lolos.
 */
export function periksaSuara(berkas, teks) {
  const data = bacaSuara(berkas);
  const lama = data.length / LAJU;
  let puncak = 0;
  for (const v of data) puncak = Math.max(puncak, Math.abs(v));
  const ujung = data.subarray(Math.max(0, data.length - Math.round(0.03 * LAJU)));
  const rmsUjung = Math.sqrt(ujung.reduce((j, v) => j + v * v, 0) / ujung.length);
  const salah = [];
  if (!(puncak > 0.05)) salah.push('hening');
  if (lama < Math.max(0.6, teks.trim().split(/\s+/).length * 0.2)) salah.push(`terlalu pendek (${lama.toFixed(1)} dtk)`);
  if (rmsUjung > puncak * 0.05) salah.push('terpotong (ujungnya masih berbunyi)');
  return { lama, puncak, salah };
}

/** Suara yang tersedia di `folder`: Map id adegan -> data mono 44,1 kHz. */
export function muatSuara(folder, ids) {
  const hasil = new Map();
  for (const id of ids) {
    const berkas = path.join(folder, `${id}.wav`);
    if (fs.existsSync(berkas)) hasil.set(id, bacaSuara(berkas));
  }
  return hasil;
}

/**
 * Lama sebuah adegan (detik). Tanpa suara: durasi naskah. Dengan suara: jeda awal + suara + ekor, tetapi tidak lebih
 * pendek dari `minimum` (bawaan 80% durasi naskah) supaya peragaan di layar tidak terburu-buru.
 */
export function durasiAdegan(adegan, lamaSuara) {
  if (lamaSuara === null || lamaSuara === undefined) return adegan.durasi;
  return Math.max(AWAL + lamaSuara + (adegan.ekor ?? EKOR), adegan.minimum ?? adegan.durasi * 0.8);
}

/** Menghamparkan adegan ke garis waktu. `skala` = lama sebenarnya dibagi durasi naskah. */
export function hamparkan(naskah, suara) {
  let t = 0;
  const narasi = [];
  const adegan = naskah.map((a) => {
    const data = suara.get(a.id);
    const lamaSuara = data ? data.length / LAJU : null;
    const lama = durasiAdegan(a, lamaSuara);
    if (data) narasi.push({ id: a.id, t: t + AWAL, lama: lamaSuara, data });
    const hasil = { ...a, mulai: t, lama, skala: lama / a.durasi };
    t += lama;
    return hasil;
  });
  return { adegan, narasi, durasi: t };
}

/** Pengali volume musik per sampel: 1 di luar narasi, `kecil` selama narasi, turun 0,3 dtk dan naik 0,6 dtk. */
export function amplopMusik(n, narasi, kecil = 0.3) {
  const g = new Float32Array(n).fill(1);
  const turun = 0.3, naik = 0.6;
  for (const { t, lama } of narasi) {
    const akhir = t + lama;
    for (let i = Math.max(0, Math.floor((t - turun) * LAJU)); i < Math.min(n, Math.ceil((akhir + naik) * LAJU)); i += 1) {
      const d = i / LAJU;
      const dalam = d < t ? 1 - (t - d) / turun : d > akhir ? 1 - (d - akhir) / naik : 1;
      g[i] = Math.min(g[i], 1 - (1 - kecil) * Math.max(0, dalam));
    }
  }
  return g;
}
