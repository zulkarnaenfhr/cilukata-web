// Menyusun video tutorial: naskah TUTORIAL + klip rekaman -> foto panggung.html per bingkai (30 fps) + lagu latar
// buatan sendiri (pelan) dan efek suara aplikasi -> dirakit jadi MP4 oleh rakit.swift. Bingkai yang sama persis
// hanya difoto sekali. Juga berisi alat yang dipakai bersama penyusun promosi (iklan.mjs).
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { bukaChrome, tunggu } from './chrome.mjs';
import { LAJU, buatMusik, keWav, wus } from './musik.mjs';

const SINI = path.dirname(fileURLToPath(import.meta.url));
const PROYEK = path.resolve(SINI, '../..');
const FPS = 30;
const PINDAH = 0.35; // lama transisi (detik)
const CEPAT = 1.4; // rekaman diputar paling lambat secepat ini bila naskah tidak menentukan lamanya
const jepit = (x) => Math.min(1, Math.max(0, x));
const bulat = (x) => Math.round(x * 1000) / 1000;

/** Mengubah 'penanda+1.2' atau angka menjadi detik di dalam klip. */
export function waktuKlip(klip, nilai) {
  if (typeof nilai === 'number') return nilai;
  const [, nama, geser] = nilai.match(/^([a-zA-Z]+\d?)([+-][\d.]+)?$/);
  if (!(nama in klip.tanda)) throw new Error(`Penanda tidak ada: ${nama}`);
  return klip.tanda[nama] + Number(geser ?? 0);
}

/** Lama paling singkat sebuah keterangan tampil (detik), menurut banyaknya kata. */
const lamaBaca = (teks) => Math.max(3.6, 1.2 + 0.33 * teks.split(/\s+/).length);

/** Akhir bawaan sebuah potongan: penanda berikutnya di klip itu, atau ujung klip. */
const akhirBawaan = (klip, dari) => Math.min(klip.durasi, ...Object.values(klip.tanda).filter((t) => t > dari + 0.01));

/**
 * Menghamparkan naskah ke garis waktu: daftar potongan bertanda waktu mulai dan akhir. Rekaman dipercepat `CEPAT`
 * kali (atau sampai pas dengan `durasi` di naskah), tidak pernah diperlambat; bila keterangannya butuh waktu lebih
 * lama, gambar terakhirnya ditahan.
 */
export function garisWaktu(naskah, klip) {
  let t = 0;
  const potongan = [];
  const bunyi = [];
  const ganti = []; // waktu pergantian langkah, untuk bunyi "wus"
  for (const [urutan, adegan] of naskah.entries()) {
    if (adegan.bunyi) bunyi.push({ t: t + 0.05, nama: adegan.bunyi });
    const mulaiAdegan = t;
    if (urutan > 0) ganti.push(t);
    const daftar = adegan.kartu ? [{ durasi: adegan.durasi }] : adegan.bagian;
    for (const [i, b] of daftar.entries()) {
      const p = { urutan, adegan, mulaiAdegan, mulai: t, awalAdegan: i === 0, ket: b.ket };
      let durasi = b.durasi;
      if (!adegan.kartu) {
        const k = klip[b.klip];
        if (!k) throw new Error(`Klip belum direkam: ${b.klip}`);
        p.klip = k;
        p.dari = waktuKlip(k, b.dari);
        p.sampai = b.sampai === undefined ? akhirBawaan(k, p.dari) : waktuKlip(k, b.sampai);
        durasi ??= Math.max((p.sampai - p.dari) / CEPAT, lamaBaca(b.ket));
        p.laju = Math.max(1, (p.sampai - p.dari) / durasi);
        for (const s of k.suara) if (s.t >= p.dari && s.t < p.sampai) bunyi.push({ t: t + (s.t - p.dari) / p.laju, nama: s.nama });
      }
      p.akhir = t + durasi;
      potongan.push(p);
      t = p.akhir;
    }
  }
  return { potongan, bunyi, ganti, durasi: t, jumlah: Math.max(...naskah.map((a) => a.nomor ?? 0)) };
}

/** Foto layar klip pada detik `t`. */
export function fotoPada(klip, t, folder) {
  let pilih = klip.bingkai[0];
  for (const b of klip.bingkai) { if (b.t > t) break; pilih = b; }
  return pathToFileURL(path.join(folder, pilih.file)).href;
}

/** Keadaan panggung pada detik `t` video. */
function keadaan({ potongan, jumlah }, t, folder) {
  const i = potongan.findIndex((p) => t < p.akhir);
  const p = potongan[i < 0 ? potongan.length - 1 : i];
  const sebelum = potongan[(i < 0 ? potongan.length - 1 : i) - 1];
  const sejak = t - p.mulai;
  const sejakAdegan = t - p.mulaiAdegan;

  /** Layar HP sebuah potongan pada detik ke-`d` di dalamnya, dengan sorotan tombol dan bulatan sentuhnya. */
  const hp = (q, d) => {
    const waktu = q.dari + Math.min(d * q.laju, q.sampai - q.dari - 0.001);
    const milik = q.klip.ketuk.filter((k) => k.t >= q.dari - 0.3);
    const ketuk = milik.find((k) => !k.tanpaKlik && waktu >= k.t && waktu < k.t + 0.5);
    // Sorotan hilang sesaat sebelum klik: foto terakhir sebelum klik bisa sudah memuat layar berikutnya.
    const sorot = milik.find((k) => k.kotak && waktu >= k.mulai && waktu < k.t - 0.05);
    return {
      layar: fotoPada(q.klip, waktu, folder),
      ketuk: ketuk ? { x: ketuk.x, y: ketuk.y, k: bulat((waktu - ketuk.t) / 0.5) } : null,
      sorot: sorot ? { ...sorot.kotak, masuk: bulat(jepit((waktu - sorot.mulai) / 0.2)), t: bulat(waktu - sorot.mulai) } : null,
    };
  };
  const diam = (q) => ({ judul: q.adegan.judul, ket: q.ket, nomor: q.adegan.nomor ?? 0, teksA: 1, ketA: 1, campur: 1, ...hp(q, q.akhir - q.mulai) });

  if (p.adegan.kartu) {
    // Kartu memudar masuk di atas adegan sebelumnya (kartu pertama langsung tampil).
    const alpha = sebelum ? bulat(jepit(sejak / PINDAH)) : 1;
    const bawah = alpha < 1 && sebelum && !sebelum.adegan.kartu ? diam(sebelum) : null;
    const tKartu = bulat(Math.min(sejak, 6.5));
    return { jumlah, hp: bawah, kartu: { id: p.adegan.kartu, t: tKartu, alpha } };
  }
  const isi = hp(p, sejak);
  const sambung = sebelum && !sebelum.adegan.kartu;
  const gantiKet = p.awalAdegan || sebelum?.ket !== p.ket;
  const h = {
    ...isi, judul: p.adegan.judul, ket: p.ket, nomor: p.adegan.nomor ?? 0,
    lama: sambung && sejak < PINDAH ? hp(sebelum, sebelum.akhir - sebelum.mulai).layar : isi.layar,
    campur: sambung && sejak < PINDAH ? bulat(sejak / PINDAH) : 1,
    teksA: bulat(jepit(sejakAdegan / PINDAH)), ketA: gantiKet ? bulat(jepit(sejak / PINDAH)) : 1,
  };
  // Kartu sebelumnya memudar keluar.
  const kartu = sebelum?.adegan.kartu && sejak < PINDAH
    ? { id: sebelum.adegan.kartu, t: bulat(Math.min(sebelum.akhir - sebelum.mulai, 6.5)), alpha: bulat(1 - sejak / PINDAH) } : null;
  return { jumlah, hp: h, kartu };
}

/** Membaca WAV PCM 16-bit mono 44,1 kHz (format efek suara aplikasi). */
export function bacaWav(berkas) {
  const b = fs.readFileSync(berkas);
  let i = 12;
  while (i < b.length) {
    const nama = b.toString('ascii', i, i + 4);
    const ukuran = b.readUInt32LE(i + 4);
    if (nama === 'data') return new Int16Array(Uint8Array.from(b.subarray(i + 8, i + 8 + ukuran)).buffer);
    i += 8 + ukuran + (ukuran % 2);
  }
  throw new Error(`Data suara tidak ketemu: ${berkas}`);
}

/** Lagu latar yang pelan, bunyi pergantian langkah, dan efek suara aplikasi menjadi satu WAV. */
function tulisSuara(garis, durasi, berkas) {
  const campur = buatMusik(durasi, { ramaiSampai: durasi - 6 });
  let maks = 0;
  for (const kanal of campur) for (const v of kanal) maks = Math.max(maks, Math.abs(v));
  // Musik jauh lebih pelan daripada di promosi (puncak 0,7) supaya teks enak dibaca.
  for (const kanal of campur) for (let i = 0; i < kanal.length; i += 1) kanal[i] *= 0.22 / maks;
  for (const t of garis.ganti) wus(campur, t - 0.15, 0.035);
  for (const s of garis.bunyi) {
    const data = bacaWav(path.join(PROYEK, 'public/sounds', `${s.nama}.wav`));
    const awal = Math.round(s.t * LAJU);
    for (let i = 0; i < data.length && awal + i < campur[0].length; i += 1) {
      const v = data[i] / 32768 * 0.42;
      campur[0][awal + i] += v;
      campur[1][awal + i] += v;
    }
  }
  maks = 0;
  for (const kanal of campur) for (const v of kanal) maks = Math.max(maks, Math.abs(v));
  fs.writeFileSync(berkas, keWav(campur, Math.min(0.9, maks)));
}

/** Panda maskot (sama dengan ikon aplikasi), tanpa latar kotaknya. */
export function panda() {
  const svg = fs.readFileSync(path.join(PROYEK, 'public/icons/ikon.svg'), 'utf8');
  return `<svg viewBox="0 0 100 92" xmlns="http://www.w3.org/2000/svg">${svg.match(/<g[^>]*>([\s\S]*)<\/g>/)[1].replace(/^/, '<g transform="translate(0 2)">')}</g></svg>`;
}

/** Membuat satu MP4 dari naskah. */
export async function susun(nama, naskah, folder, keluar) {
  const klip = JSON.parse(fs.readFileSync(path.join(folder, 'klip.json'), 'utf8'));
  const garis = garisWaktu(naskah, klip);
  const total = Math.round(garis.durasi * FPS);
  const dirBingkai = path.join(folder, `bingkai-${nama}`);
  fs.rmSync(dirBingkai, { recursive: true, force: true });
  fs.mkdirSync(dirBingkai, { recursive: true });
  console.log(`${nama}: ${garis.durasi.toFixed(1)} detik, ${total} bingkai`);

  const bingkai = [];
  const chrome = await bukaChrome({ lebar: 1080, tinggi: 1920, skala: 1 });
  try {
    await chrome.kirim('Page.navigate', { url: pathToFileURL(path.join(SINI, 'panggung.html')).href });
    await tunggu('panggung siap', () => chrome.jalankan('typeof gambar === "function"'));
    await chrome.jalankan(`siapkan(${JSON.stringify({ panda: panda() })})`);
    let sidik = '';
    for (let n = 0; n < total; n += 1) {
      const k = JSON.stringify(keadaan(garis, n / FPS, folder));
      if (k === sidik) { bingkai.at(-1).n += 1; continue; }
      sidik = k;
      await chrome.jalankan(`gambar(${k})`);
      const { data } = await chrome.kirim('Page.captureScreenshot', { format: 'jpeg', quality: 93 });
      const file = path.join(dirBingkai, `${String(bingkai.length).padStart(5, '0')}.jpg`);
      fs.writeFileSync(file, Buffer.from(data, 'base64'));
      bingkai.push({ file, n: 1 });
    }
  } finally {
    await chrome.tutup();
  }
  const suara = path.join(folder, `${nama}.wav`);
  tulisSuara(garis, total / FPS, suara);
  const daftar = path.join(folder, `${nama}.json`);
  fs.mkdirSync(path.dirname(keluar), { recursive: true });
  fs.writeFileSync(daftar, JSON.stringify({ fps: FPS, lebar: 1080, tinggi: 1920, bingkai, suara, keluar, kanal: 2, bitrate: 3_000_000 }));
  execFileSync('/usr/bin/swift', ['-suppress-warnings', path.join(SINI, 'rakit.swift'), daftar], { stdio: 'inherit' });
}
