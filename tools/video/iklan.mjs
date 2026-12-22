// Menyusun video promosi lanskap 1920x1080: naskah PROMOSI + klip tiga perangkat -> foto iklan.html per bingkai
// (30 fps) + lagu latar buatan sendiri dan efek suara aplikasi -> dirakit jadi MP4 oleh rakit.swift.
// Bingkai yang sama persis hanya difoto sekali.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { bukaChrome, tunggu } from './chrome.mjs';
import { LAJU, buatMusik, keWav, wus } from './musik.mjs';
import { PERANGKAT } from './rekam-iklan.mjs';
import { bacaWav, fotoPada, waktuKlip } from './susun.mjs';

const SINI = path.dirname(fileURLToPath(import.meta.url));
const PROYEK = path.resolve(SINI, '../..');
const FPS = 30;
const PINDAH = 0.35; // lama pergantian isi layar (detik)
const bulat = (x) => Math.round(x * 1000) / 1000;

/** Menghamparkan naskah: adegan bertanda waktu, potongan rekaman tiap perangkat, dan daftar efek suara. */
export function garisWaktu(naskah, klip) {
  let t = 0;
  const adegan = [];
  const layar = {};
  const bunyi = [];
  for (const a of naskah) {
    adegan.push({ ...a, mulai: t });
    for (const [perangkat, daftar] of Object.entries(a.layar ?? {})) {
      let u = t;
      for (const b of daftar) {
        const k = klip[b.klip];
        if (!k) throw new Error(`Klip belum direkam: ${b.klip}`);
        const dari = waktuKlip(k, b.dari ?? 0);
        const durasi = b.durasi ?? a.durasi - (u - t);
        const sampai = b.sampai === undefined ? dari + durasi : waktuKlip(k, b.sampai);
        const laju = Math.max(1, (sampai - dari) / durasi);
        (layar[perangkat] ??= []).push({ mulai: u, akhir: u + durasi, klip: k, dari, sampai, laju });
        // Efek suara hanya dari perangkat yang ditandai, supaya tidak bertumpuk.
        if (b.suara) {
          for (const s of k.suara) if (s.t >= dari && s.t < sampai && (s.t - dari) / laju < durasi) bunyi.push({ t: u + (s.t - dari) / laju, nama: s.nama });
        }
        u += durasi;
      }
    }
    t += a.durasi;
  }
  return { adegan, layar, bunyi, durasi: t };
}

/** Gambar layar satu potongan pada detik video `t`, beserta ketukan yang sedang tampil. */
function isiLayar(p, t, folder) {
  const waktu = Math.max(0, p.dari + Math.min((t - p.mulai) * p.laju, p.sampai - p.dari - 0.001));
  const ketuk = p.klip.ketuk.find((k) => waktu >= k.t && waktu < k.t + 0.5 && k.t >= p.dari - 0.3);
  return { src: fotoPada(p.klip, waktu, folder), ketuk: ketuk ? { x: ketuk.x, y: ketuk.y, k: bulat((waktu - ketuk.t) / 0.5) } : null };
}

/** Keadaan panggung pada detik `t` video. */
function keadaan(garis, t, folder) {
  let i = 0;
  while (i + 1 < garis.adegan.length && t >= garis.adegan[i + 1].mulai) i += 1;
  const a = garis.adegan[i];
  const layar = {};
  for (const [perangkat, daftar] of Object.entries(garis.layar)) {
    let j = -1;
    while (j + 1 < daftar.length && t >= daftar[j + 1].mulai) j += 1;
    if (j < 0) continue;
    // Sesudah potongannya habis, gambar terakhirnya ditahan (perangkat bisa sedang keluar layar).
    const p = daftar[j];
    const isi = isiLayar(p, Math.min(t, p.akhir), folder);
    const lewat = t - p.mulai;
    if (j > 0 && lewat < PINDAH) {
      isi.lama = isiLayar(daftar[j - 1], daftar[j - 1].akhir, folder).src;
      isi.campur = bulat(lewat / PINDAH);
    }
    layar[perangkat] = isi;
  }
  return { id: a.id, lalu: garis.adegan[i - 1]?.id ?? null, t: bulat(t - a.mulai), durasi: a.durasi, lamaLalu: garis.adegan[i - 1]?.durasi ?? 0, teks: a.teks, layar };
}

/** Lagu latar, bunyi pergantian adegan, dan efek suara aplikasi menjadi satu WAV. */
function tulisSuara(garis, durasi, berkas) {
  const ramaiSampai = garis.adegan.at(-1).mulai;
  const campur = buatMusik(durasi, { ramaiDari: garis.adegan[1].mulai, ramaiSampai });
  for (const a of garis.adegan.slice(1)) wus(campur, a.mulai - 0.15);
  for (const s of garis.bunyi) {
    const data = bacaWav(path.join(PROYEK, 'public/sounds', `${s.nama}.wav`));
    const awal = Math.round(s.t * LAJU);
    for (let i = 0; i < data.length && awal + i < campur[0].length; i += 1) {
      const v = data[i] / 32768 * 0.28;
      campur[0][awal + i] += v;
      campur[1][awal + i] += v;
    }
  }
  fs.writeFileSync(berkas, keWav(campur));
}

/** Panda maskot (sama dengan ikon aplikasi), tanpa latar kotaknya. */
function panda() {
  const svg = fs.readFileSync(path.join(PROYEK, 'public/icons/ikon.svg'), 'utf8');
  return `<svg viewBox="0 0 100 92" xmlns="http://www.w3.org/2000/svg">${svg.match(/<g[^>]*>([\s\S]*)<\/g>/)[1].replace(/^/, '<g transform="translate(0 2)">')}</g></svg>`;
}

/** Membuat MP4 promosi. */
export async function susunIklan(naskah, folder, keluar) {
  const klip = JSON.parse(fs.readFileSync(path.join(folder, 'klip-iklan.json'), 'utf8'));
  const garis = garisWaktu(naskah, klip);
  const total = Math.round(garis.durasi * FPS);
  const dirBingkai = path.join(folder, 'bingkai-iklan');
  fs.rmSync(dirBingkai, { recursive: true, force: true });
  fs.mkdirSync(dirBingkai, { recursive: true });
  console.log(`promosi: ${garis.durasi.toFixed(1)} detik, ${total} bingkai`);

  const bingkai = [];
  const chrome = await bukaChrome({ lebar: 1920, tinggi: 1080, skala: 1 });
  try {
    await chrome.kirim('Page.navigate', { url: pathToFileURL(path.join(SINI, 'iklan.html')).href });
    await tunggu('panggung siap', () => chrome.jalankan('typeof gambar === "function"'));
    await chrome.jalankan(`siapkan(${JSON.stringify({ panda: panda(), perangkat: PERANGKAT })})`);
    let sidik = '';
    for (let n = 0; n < total; n += 1) {
      const k = JSON.stringify(keadaan(garis, n / FPS, folder));
      await chrome.jalankan(`gambar(${k})`);
      // Sidik diambil dari keadaan halaman sesudah digambar: bingkai yang tidak berubah tidak difoto ulang.
      const baru = await chrome.jalankan('sidik()');
      if (baru === sidik) { bingkai.at(-1).n += 1; continue; }
      sidik = baru;
      const { data } = await chrome.kirim('Page.captureScreenshot', { format: 'jpeg', quality: 93 });
      const file = path.join(dirBingkai, `${String(bingkai.length).padStart(5, '0')}.jpg`);
      fs.writeFileSync(file, Buffer.from(data, 'base64'));
      bingkai.push({ file, n: 1 });
    }
  } finally {
    await chrome.tutup();
  }
  const suara = path.join(folder, 'promosi.wav');
  tulisSuara(garis, total / FPS, suara);
  const daftar = path.join(folder, 'promosi.json');
  fs.mkdirSync(path.dirname(keluar), { recursive: true });
  fs.writeFileSync(daftar, JSON.stringify({ fps: FPS, lebar: 1920, tinggi: 1080, bingkai, suara, keluar, kanal: 2, bitrate: 6_000_000 }));
  execFileSync('/usr/bin/swift', ['-suppress-warnings', path.join(SINI, 'rakit.swift'), daftar], { stdio: 'inherit' });
}
