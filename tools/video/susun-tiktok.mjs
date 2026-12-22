// Menyusun video gaya TikTok: naskah-tiktok.mjs + klip rekaman -> foto panggung-tiktok.html per bingkai (30 fps) +
// ketukan dan efek suara buatan sendiri -> dirakit jadi MP4 oleh rakit.swift. Sambil memotret, zona aman diperiksa.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { bukaChrome, tunggu } from './chrome.mjs';
import { EFEK, buatKetukan } from './musik-tiktok.mjs';
import { LAJU, keWav } from './musik.mjs';
import { bacaWav, fotoPada, waktuKlip } from './susun.mjs';

const SINI = path.dirname(fileURLToPath(import.meta.url));
const PROYEK = path.resolve(SINI, '../..');
const FPS = 30;
const jepit = (x, a = 0, z = 1) => Math.min(z, Math.max(a, x));
const lembut = (x) => 1 - (1 - x) ** 3;

/** Jendela layar rekaman: tengah (510, 1100), paling besar 780x976 (bingkai luar 108..912 x 600..1600). */
const JENDELA = { cx: 510, cy: 1100, lebar: 780, tinggi: 976, tepi: 12 };
const CSS = { lebar: 390, tinggi: 844 }; // ukuran layar rekaman HP
const PENUH = { s: JENDELA.tinggi / CSS.tinggi, fx: CSS.lebar / 2, fy: CSS.tinggi / 2 };
const SESUDAH_KETUK = 0.4; // detik video untuk menampilkan hasil ketukan

/** Menghamparkan naskah: adegan bertanda waktu, potongan layar, dan efek suara. */
export function garisWaktu(naskah, klip) {
  let t = 0;
  const adegan = [];
  const bunyi = [];
  const tambah = (waktu, nama) => { if (!bunyi.some((b) => b.nama === nama && Math.abs(b.t - waktu) < 0.08)) bunyi.push({ t: waktu, nama }); };
  for (const [i, a] of naskah.entries()) {
    if (i > 0) tambah(t, 'wus');
    for (const [d, nama] of a.efek ?? []) tambah(t + d, nama);
    const potongan = [];
    let u = a.layarDari ?? 0;
    for (const s of a.layar ?? []) {
      const k = klip[s.klip];
      if (!k) throw new Error(`Klip belum direkam: ${s.klip}`);
      const p = { ...s, k, mulai: u, dari: waktuKlip(k, s.dari), sampai: s.sampai === undefined ? null : waktuKlip(k, s.sampai) };
      // Potongan "ketuk": lingkari tombolnya, tahan sesaat sebelum diketuk, lalu tampilkan hasil ketukan.
      p.tombol = s.kamera.ketuk ? k.ketuk.find((x) => x.kotak && !x.tanpaKlik && x.t > p.dari && x.t <= p.sampai + 0.4) : null;
      if (s.kamera.ketuk && !p.tombol) throw new Error(`Tidak ada tombol yang diketuk di ${a.id}/${s.klip} ${p.dari}-${p.sampai}`);
      p.laju = Math.max(1, (p.sampai - p.dari) / s.durasi);
      potongan.push(p);
      const keVideo = (waktu) => t + u + (p.tombol ? Math.min(waktu - p.dari, s.durasi - SESUDAH_KETUK) : (waktu - p.dari) / p.laju);
      if (p.tombol) tambah(t + u + s.durasi - SESUDAH_KETUK, 'pop');
      if (s.suara) {
        for (const x of k.suara) if (x.t >= p.dari && x.t < p.sampai) tambah(keVideo(x.t), x.nama);
      }
      u += s.durasi;
    }
    const akhirLayar = a.layarSampai ?? a.durasi;
    if (a.layar && Math.abs(u - akhirLayar) > 0.001) throw new Error(`Lama potongan layar ${a.id}: ${u.toFixed(2)}, seharusnya ${akhirLayar}`);
    adegan.push({ ...a, mulai: t, potongan });
    t += a.durasi;
  }
  return { adegan, bunyi, durasi: t, jumlah: Math.max(0, ...naskah.map((a) => a.nomor ?? 0)) };
}

/** Detik klip yang tampil pada detik ke-`d` sebuah potongan. */
function waktuPotongan(p, d) {
  if (p.tombol) {
    const tahan = p.tombol.t - 0.08, saatKetuk = p.durasi - SESUDAH_KETUK;
    if (d >= saatKetuk) return tahan + (d - saatKetuk);
    const laju = Math.max(1, (tahan - p.dari) / saatKetuk);
    return Math.min(p.dari + d * laju, tahan);
  }
  return p.dari + Math.min(d * p.laju, Math.max(0, p.sampai - p.dari - 0.001));
}

const kamera = (p) => (p.kamera === 'penuh' ? PENUH
  : { s: p.kamera.s, fx: p.kamera.fx ?? p.tombol?.x ?? CSS.lebar / 2, fy: p.kamera.fy ?? p.tombol.y });

/** Layar rekaman pada detik `t` adegan: foto, posisi (zoom dan geser), lingkaran tombol, dan riak sentuhan. */
function isiLayar(a, t, folder) {
  if (!a.potongan.length || t < a.potongan[0].mulai || t >= (a.layarSampai ?? a.durasi)) return null;
  let i = 0;
  while (i + 1 < a.potongan.length && t >= a.potongan[i + 1].mulai) i += 1;
  const p = a.potongan[i];
  const d = t - p.mulai;
  const waktu = waktuPotongan(p, d);

  // Zoom berpindah cepat dari potongan sebelumnya, lalu terus mendekat pelan.
  const tujuan = kamera(p);
  const asal = i ? kamera(a.potongan[i - 1]) : { ...tujuan, s: tujuan.s * 0.9 };
  const u = lembut(jepit(d / 0.22));
  const campur = (kunci) => asal[kunci] + (tujuan[kunci] - asal[kunci]) * u;
  const s = campur('s') * (1 + 0.025 * jepit(d / p.durasi));
  const w = Math.min(JENDELA.lebar, CSS.lebar * s), h = Math.min(JENDELA.tinggi, CSS.tinggi * s);
  const geserX = jepit(campur('fx') * s - w / 2, 0, CSS.lebar * s - w);
  const geserY = jepit(campur('fy') * s - h / 2, 0, CSS.tinggi * s - h);
  const ox = JENDELA.cx - w / 2, oy = JENDELA.cy - h / 2;
  const T = JENDELA.tepi;

  const tombol = p.k.ketuk.find((x) => x.kotak && (!x.tanpaKlik || p.lingkari) && waktu >= x.mulai && waktu < x.t - 0.04);
  let lingkar = null;
  if (tombol && u > 0.6) {
    const r = tombol.kotak, lebih = 14;
    const x0 = Math.max(ox - 4, ox + r.x * s - geserX - lebih), y0 = Math.max(oy - 4, oy + r.y * s - geserY - lebih);
    const x1 = Math.min(ox + w + 4, ox + (r.x + r.w) * s - geserX + lebih), y1 = Math.min(oy + h + 4, oy + (r.y + r.h) * s - geserY + lebih);
    if (x1 - x0 > 30 && y1 - y0 > 30) lingkar = { x: x0, y: y0, w: x1 - x0, h: y1 - y0, k: jepit(p.tombol ? d / 0.4 : (waktu - tombol.mulai) / 0.25) };
  }
  const ketuk = p.k.ketuk.find((x) => !x.tanpaKlik && waktu >= x.t && waktu < x.t + 0.4 && x.t >= p.dari - 0.1);

  // Riak hanya bila titik ketuknya ada di dalam jendela (tidak tergeser ke luar oleh zoom).
  let sentuh = null;
  if (ketuk) {
    const x = ox + ketuk.x * s - geserX, y = oy + ketuk.y * s - geserY;
    if (x >= ox && x <= ox + w && y >= oy && y <= oy + h) sentuh = { x, y, k: (waktu - ketuk.t) / 0.4 };
  }
  return {
    src: fotoPada(p.k, waktu, folder),
    bingkai: { x: ox - T, y: oy - T, w: w + 2 * T, h: h + 2 * T },
    foto: { x: -geserX, y: -geserY, w: CSS.lebar * s, h: CSS.tinggi * s },
    lingkar,
    sentuh,
  };
}

/** Keadaan panggung pada detik `T` video. */
export function keadaan(garis, T, folder, klip) {
  let i = 0;
  while (i + 1 < garis.adegan.length && T >= garis.adegan[i + 1].mulai - 1e-6) i += 1;
  const a = garis.adegan[i];
  const t = Math.max(0, T - a.mulai);
  const gambar = Object.fromEntries(Object.entries(a.gambar ?? {}).map(([n, [nama, d]]) => [n, fotoPada(klip[nama], d, folder)]));
  return {
    adegan: i, t, T, durasi: a.durasi, latar: a.latar, latarLalu: garis.adegan[i - 1]?.latar, nomor: a.nomor, jumlah: garis.jumlah,
    teks: a.teks, teksLain: a.teksLain, khusus: a.khusus, url: a.url, xpDari: a.xpDari, momo: a.momo ?? [], goyang: a.goyang,
    gambar, layar: isiLayar(a, t, folder),
  };
}

/** Ketukan ceria, efek pop/tik/ting, dan bunyi aplikasi dari rekaman menjadi satu WAV. */
function tulisSuara(garis, durasi, berkas, { keras, penuhDari }) {
  const musik = buatKetukan(durasi, { penuhDari });
  const efek = [new Float32Array(musik[0].length), new Float32Array(musik[0].length)];
  for (const s of garis.bunyi) {
    if (EFEK[s.nama]) { EFEK[s.nama](efek, s.t); continue; }
    const data = bacaWav(path.join(PROYEK, 'public/sounds', `${s.nama}.wav`));
    const awal = Math.round(s.t * LAJU);
    for (let i = 0; i < data.length && awal + i < efek[0].length; i += 1) {
      const v = data[i] / 32768 * 0.42;
      efek[0][awal + i] += v;
      efek[1][awal + i] += v;
    }
  }
  // Puncak dibulatkan lembut (tanh) supaya terdengar penuh tanpa pecah.
  const campur = [0, 1].map((c) => musik[c].map((v, i) => Math.tanh(v * keras + efek[c][i])));
  fs.writeFileSync(berkas, keWav(campur, 0.89));
}

/** Membuat satu MP4 dari naskah. */
export async function susunTiktok(nama, naskah, klip, folder, keluar, suaraPilihan) {
  const garis = garisWaktu(naskah, klip);
  const total = Math.round(garis.durasi * FPS);
  const dirBingkai = path.join(folder, `bingkai-tiktok-${nama}`);
  fs.rmSync(dirBingkai, { recursive: true, force: true });
  fs.mkdirSync(dirBingkai, { recursive: true });
  console.log(`${nama}: ${garis.durasi.toFixed(1)} detik, ${total} bingkai`);

  const bingkai = [];
  const temuan = new Set();
  const chrome = await bukaChrome({ lebar: 1080, tinggi: 1920, skala: 1 });
  try {
    await chrome.kirim('Page.navigate', { url: pathToFileURL(path.join(SINI, 'panggung-tiktok.html')).href });
    await tunggu('panggung siap', () => chrome.jalankan('typeof gambar === "function"'));
    for (let n = 0; n < total; n += 1) {
      const k = keadaan(garis, n / FPS, folder, klip);
      await chrome.jalankan(`gambar(${JSON.stringify(k)})`);
      // Zona aman diperiksa tiap seperempat detik, sesudah animasi masuk adegan selesai.
      if (n % 8 === 0 && k.t > 0.5) {
        for (const s of await chrome.jalankan('periksa()')) temuan.add(`${naskah[k.adegan].id}: ${s.replace(/ [xy] -?\d+\.\..*$/, '')} (mis. detik ${(n / FPS).toFixed(1)}: ${s.match(/ x .*$/)?.[0] ?? ''})`);
      }
      const { data } = await chrome.kirim('Page.captureScreenshot', { format: 'jpeg', quality: 92 });
      const file = path.join(dirBingkai, `${String(n).padStart(5, '0')}.jpg`);
      fs.writeFileSync(file, Buffer.from(data, 'base64'));
      bingkai.push({ file, n: 1 });
    }
  } finally {
    await chrome.tutup();
  }
  const unik = [...new Map([...temuan].map((s) => [s.replace(/ \(mis\..*$/, ''), s])).values()];
  console.log(unik.length ? `PERIKSA ZONA AMAN:\n  ${unik.join('\n  ')}` : 'zona aman: tidak ada temuan');
  const suara = path.join(folder, `tiktok-${nama}.wav`);
  tulisSuara(garis, total / FPS, suara, suaraPilihan);
  const daftar = path.join(folder, `tiktok-${nama}.json`);
  fs.mkdirSync(path.dirname(keluar), { recursive: true });
  fs.writeFileSync(daftar, JSON.stringify({ fps: FPS, lebar: 1080, tinggi: 1920, bingkai, suara, keluar, kanal: 2, bitrate: 5_000_000 }));
  execFileSync('/usr/bin/swift', ['-suppress-warnings', path.join(SINI, 'rakit.swift'), daftar], { stdio: 'inherit' });
  // Batas potongan (detik), dipakai untuk memeriksa hasil dengan intip.swift.
  return garis.adegan.flatMap((a) => [a.mulai, ...a.potongan.map((p) => a.mulai + p.mulai)]);
}
