// Menyusun bingkai video: naskah + klip rekaman -> foto panggung.html per bingkai (30 fps) + trek efek suara
// -> dirakit jadi MP4 oleh rakit.swift. Bingkai yang sama persis hanya difoto sekali.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { bukaChrome, tunggu } from './chrome.mjs';

const SINI = path.dirname(fileURLToPath(import.meta.url));
const PROYEK = path.resolve(SINI, '../..');
const FPS = 30;
const PINDAH = 0.35; // lama transisi (detik)
const jepit = (x) => Math.min(1, Math.max(0, x));
const bulat = (x) => Math.round(x * 1000) / 1000;

/** Mengubah 'penanda+1.2' atau angka menjadi detik di dalam klip. */
export function waktuKlip(klip, nilai) {
  if (typeof nilai === 'number') return nilai;
  const [, nama, geser] = nilai.match(/^([a-zA-Z]+\d?)([+-][\d.]+)?$/);
  if (!(nama in klip.tanda)) throw new Error(`Penanda tidak ada: ${nama}`);
  return klip.tanda[nama] + Number(geser ?? 0);
}

/** Menghamparkan naskah ke garis waktu: daftar potongan bertanda waktu mulai dan akhir. */
function garisWaktu(naskah, klip) {
  let t = 0;
  const potongan = [];
  const bunyi = [];
  for (const [urutan, adegan] of naskah.entries()) {
    if (adegan.bunyi) bunyi.push({ t: t + 0.05, nama: adegan.bunyi });
    const mulaiAdegan = t;
    const daftar = adegan.kartu ? [{ durasi: adegan.durasi }] : adegan.bagian;
    for (const [i, b] of daftar.entries()) {
      const p = { urutan, adegan, mulaiAdegan, mulai: t, akhir: t + b.durasi, awalAdegan: i === 0, ket: b.ket };
      if (!adegan.kartu) {
        const k = klip[b.klip];
        if (!k) throw new Error(`Klip belum direkam: ${b.klip}`);
        p.klip = k;
        p.dari = waktuKlip(k, b.dari);
        p.sampai = waktuKlip(k, b.sampai);
        p.laju = (p.sampai - p.dari) / b.durasi;
        for (const s of k.suara) if (s.t >= p.dari && s.t < p.sampai) bunyi.push({ t: t + (s.t - p.dari) / p.laju, nama: s.nama });
      }
      potongan.push(p);
      t = p.akhir;
    }
  }
  return { potongan, bunyi, durasi: t };
}

/** Foto layar klip pada detik `t`. */
export function fotoPada(klip, t, folder) {
  let pilih = klip.bingkai[0];
  for (const b of klip.bingkai) { if (b.t > t) break; pilih = b; }
  return pathToFileURL(path.join(folder, pilih.file)).href;
}

/** Keadaan panggung pada detik `t` video. */
function keadaan({ potongan }, t, folder) {
  const i = potongan.findIndex((p) => t < p.akhir);
  const p = potongan[i < 0 ? potongan.length - 1 : i];
  const sebelum = potongan[(i < 0 ? potongan.length - 1 : i) - 1];
  const sejak = t - p.mulai;
  const sejakAdegan = t - p.mulaiAdegan;

  /** Layar HP sebuah potongan pada detik ke-`d` di dalamnya. */
  const hp = (q, d) => {
    const waktu = q.dari + Math.min(d * q.laju, q.sampai - q.dari - 0.001);
    const ketuk = q.klip.ketuk.find((k) => waktu >= k.t && waktu < k.t + 0.5 && k.t >= q.dari - 0.3);
    return { layar: fotoPada(q.klip, waktu, folder), ketuk: ketuk ? { x: ketuk.x, y: ketuk.y, k: bulat((waktu - ketuk.t) / 0.5) } : null };
  };
  const diam = (q) => ({ judul: q.adegan.judul, ket: q.ket, nomor: q.adegan.nomor ?? 0, teksA: 1, ketA: 1, campur: 1, ...hp(q, q.akhir - q.mulai) });

  if (p.adegan.kartu) {
    // Kartu memudar masuk di atas adegan sebelumnya (kartu pertama langsung tampil).
    const alpha = sebelum ? bulat(jepit(sejak / PINDAH)) : 1;
    const bawah = alpha < 1 && sebelum && !sebelum.adegan.kartu ? diam(sebelum) : null;
    const tKartu = bulat(Math.min(sejak, 6.5));
    return { hp: bawah, kartu: { id: p.adegan.kartu, t: tKartu, alpha } };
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
  return { hp: h, kartu };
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

/** Mencampur efek suara ke satu WAV sepanjang video. */
function tulisSuara(bunyi, durasi, berkas) {
  const laju = 44100;
  const n = Math.round(durasi * laju);
  const campur = new Int16Array(n);
  for (const s of bunyi) {
    const data = bacaWav(path.join(PROYEK, 'public/sounds', `${s.nama}.wav`));
    const awal = Math.round(s.t * laju);
    for (let i = 0; i < data.length && awal + i < n; i += 1) campur[awal + i] = Math.max(-32768, Math.min(32767, campur[awal + i] + data[i] * 0.7));
  }
  const kepala = Buffer.alloc(44);
  kepala.write('RIFF'); kepala.writeUInt32LE(36 + n * 2, 4); kepala.write('WAVEfmt ', 8); kepala.writeUInt32LE(16, 16);
  kepala.writeUInt16LE(1, 20); kepala.writeUInt16LE(1, 22); kepala.writeUInt32LE(laju, 24); kepala.writeUInt32LE(laju * 2, 28);
  kepala.writeUInt16LE(2, 32); kepala.writeUInt16LE(16, 34); kepala.write('data', 36); kepala.writeUInt32LE(n * 2, 40);
  fs.writeFileSync(berkas, Buffer.concat([kepala, Buffer.from(campur.buffer)]));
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
  tulisSuara(garis.bunyi, total / FPS, suara);
  const daftar = path.join(folder, `${nama}.json`);
  fs.mkdirSync(path.dirname(keluar), { recursive: true });
  fs.writeFileSync(daftar, JSON.stringify({ fps: FPS, lebar: 1080, tinggi: 1920, bingkai, suara, keluar }));
  execFileSync('/usr/bin/swift', ['-suppress-warnings', path.join(SINI, 'rakit.swift'), daftar], { stdio: 'inherit' });
}
