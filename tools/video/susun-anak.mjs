// Menyusun video anak (versi 3): naskah-anak.mjs + klip rekaman + suara narasi (bila ada) -> foto panggung-anak.html
// per bingkai (30 fps) + lagu, efek, dan narasi -> dirakit jadi MP4 oleh rakit.swift. Zona aman diperiksa sambil
// memotret. Semua waktu di naskah adalah "detik naskah"; bila suara membuat adegan lebih panjang atau pendek, seluruh
// gerak adegan itu diregangkan sebanding (`skala`).
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { bukaChrome, tunggu } from './chrome.mjs';
import { LAJU, keWav } from './musik.mjs';
import { EFEK_ANAK, buatLagu } from './musik-anak.mjs';
import { amplopMusik, bacaSuara, hamparkan } from './suara-anak.mjs';
import { bacaWav, fotoPada, waktuKlip } from './susun.mjs';

const SINI = path.dirname(fileURLToPath(import.meta.url));
const PROYEK = path.resolve(SINI, '../..');
export const FPS = 30;
const PEKERJA = 4; // banyaknya Chrome yang memotret bersamaan
/** Lama bintang hadiah di akhir sebuah misi (detik sebenarnya). */
export const LAMA_HADIAH = 2.2;
const jepit = (x, a = 0, z = 1) => Math.min(z, Math.max(a, x));
const lembut = (x) => 1 - (1 - x) ** 3;

/** Jendela layar rekaman: tengah (500, 1008), paling besar 800 x 784 (bingkai luar 87..913 x 603..1413). */
const JENDELA = { cx: 500, cy: 1008, lebar: 800, tinggi: 784, tepi: 13 };
const CSS = { lebar: 390, tinggi: 844 }; // ukuran layar rekaman HP
const PENUH = { s: JENDELA.tinggi / CSS.tinggi, fx: CSS.lebar / 2, fy: CSS.tinggi / 2 };
const SESUDAH_KETUK = 0.6; // detik naskah untuk menampilkan hasil ketukan

/** Ketukan ke-`n` (yang punya sorotan) sesudah sebuah penanda di klip. */
export function ketukanSesudah(klip, tanda, n = 0) {
  const sejak = waktuKlip(klip, tanda);
  const x = klip.ketuk.filter((k) => k.kotak && !k.tanpaKlik && k.mulai >= sejak - 0.05)[n];
  if (!x) throw new Error(`Ketukan ke-${n} sesudah ${tanda} tidak ada`);
  return x;
}

/** Menghamparkan naskah: adegan bertanda waktu, potongan layar, efek suara, dan bagian lagu. */
export function garisWaktu(naskah, klip, suara = new Map()) {
  const dasar = hamparkan(naskah, suara);
  const bunyi = [];
  const tambah = (t, nama) => { if (!bunyi.some((b) => b.nama === nama && Math.abs(b.t - t) < 0.12)) bunyi.push({ t, nama }); };
  const adegan = dasar.adegan.map((a, i) => {
    const nyata = (detikNaskah) => a.mulai + detikNaskah * a.skala;
    if (i > 0) tambah(a.mulai, 'wus');
    for (const [d, nama] of a.efek ?? []) tambah(nyata(d), nama);
    if (a.hadiah) tambah(a.mulai + a.lama - LAMA_HADIAH + 0.1, 'bintang');
    const potongan = [];
    let u = a.layarDari ?? 0;
    for (const s of a.layar ?? []) {
      const k = klip[s.klip];
      if (!k) throw new Error(`Klip belum direkam: ${s.klip}`);
      const p = { ...s, k, mulai: u };
      if (s.ketuk) {
        // Potongan "ketuk": lingkari tombolnya, tahan sebelum diketuk, lalu tampilkan hasil ketukan.
        p.tombol = ketukanSesudah(k, s.ketuk[0], s.ketuk[1]);
        p.dari = Math.max(0, p.tombol.mulai - 0.2);
        p.sampai = p.tombol.t + 0.05;
      } else {
        p.dari = waktuKlip(k, s.dari);
        p.sampai = waktuKlip(k, s.sampai);
      }
      // Rekaman diputar paling cepat mengikuti lama potongan, tidak pernah diperlambat.
      p.laju = Math.max(1, (p.sampai - p.dari) / s.durasi);
      potongan.push(p);
      if (p.tombol) {
        tambah(nyata(u + s.durasi - SESUDAH_KETUK), 'pop');
        for (const x of k.suara) if (Math.abs(x.t - p.tombol.t) < 0.8) tambah(nyata(u + s.durasi - SESUDAH_KETUK) + 0.15, x.nama);
      } else if (s.suara) {
        for (const x of k.suara) if (x.t >= p.dari && x.t < p.sampai) tambah(nyata(u + (x.t - p.dari) / p.laju), x.nama);
      }
      u += s.durasi;
    }
    const akhirLayar = a.layarSampai ?? a.durasi;
    if (a.layar && Math.abs(u - akhirLayar) > 0.001) throw new Error(`Lama potongan layar ${a.id}: ${u.toFixed(2)}, seharusnya ${akhirLayar}`);
    return { ...a, potongan };
  });
  const bagian = adegan.map((a) => ({ t: a.mulai, nama: a.musik ?? 'A' }));
  // Ucapan percakapan (`ucap-*`, dari buat-ucapan.mjs) diperlakukan seperti narasi: keras dan musik mengecil.
  const ucapan = bunyi.filter((b) => b.nama.startsWith('ucap-'))
    .map((b) => ({ id: b.nama, t: b.t, data: bacaSuara(path.join(SINI, 'suara-ucap', `${b.nama}.wav`)) }));
  return { adegan, bunyi: bunyi.filter((b) => !b.nama.startsWith('ucap-')), bagian, narasi: [...dasar.narasi, ...ucapan], durasi: dasar.durasi, jumlah: Math.max(0, ...naskah.map((a) => a.nomor ?? 0)) };
}

/** Detik klip yang tampil pada detik ke-`d` sebuah potongan. */
function waktuPotongan(p, d) {
  if (p.tombol) {
    const tahan = p.tombol.t - 0.1, saatKetuk = p.durasi - SESUDAH_KETUK;
    if (d >= saatKetuk) return tahan + (d - saatKetuk);
    const laju = Math.max(1, (tahan - p.dari) / saatKetuk);
    return Math.min(p.dari + d * laju, tahan);
  }
  return p.dari + Math.min(d * p.laju, Math.max(0, p.sampai - p.dari - 0.001));
}

const kamera = (p, penuh) => (!p.kamera || p.kamera === 'penuh' ? penuh
  : { s: p.kamera.s, fx: p.kamera.fx ?? p.tombol?.x ?? CSS.lebar / 2, fy: p.kamera.fy ?? p.tombol.y });

/** Layar rekaman pada detik naskah `t` sebuah adegan: foto, zoom, lingkaran tombol, label Inggris, dan riak sentuhan. */
export function isiLayar(a, t, folder) {
  if (!a.potongan.length || t < a.potongan[0].mulai || t >= (a.layarSampai ?? a.durasi)) return null;
  let i = 0;
  while (i + 1 < a.potongan.length && t >= a.potongan[i + 1].mulai) i += 1;
  const p = a.potongan[i];
  const d = t - p.mulai;
  const waktu = waktuPotongan(p, d);

  // Zoom berpindah halus dari potongan sebelumnya, lalu terus mendekat pelan.
  const jendela = a.jendela ?? JENDELA; // adegan boleh memakai jendela layar sendiri
  const css = p.k.ukuran ?? CSS; // klip boleh direkam dengan tinggi layar lain
  const penuh = { ...PENUH, s: jendela.tinggi / CSS.tinggi };
  const tujuan = kamera(p, penuh);
  const asal = i ? kamera(a.potongan[i - 1], penuh) : { ...tujuan, s: tujuan.s * 0.92 };
  const u = lembut(jepit(d / 0.4));
  const campur = (kunci) => asal[kunci] + (tujuan[kunci] - asal[kunci]) * u;
  const s = campur('s') * (1 + 0.02 * jepit(d / p.durasi));
  const w = Math.min(jendela.lebar, css.lebar * s), h = Math.min(jendela.tinggi, css.tinggi * s);
  const geserX = jepit(campur('fx') * s - w / 2, 0, css.lebar * s - w);
  const geserY = jepit(campur('fy') * s - h / 2, 0, css.tinggi * s - h);
  const ox = jendela.cx - w / 2, oy = jendela.cy - h / 2;
  const T = jendela.tepi;

  // Yang disorot: tombol yang akan diketuk, atau daerah yang ditunjuk naskah (`sorot`, piksel layar HP).
  const tombol = p.sorot ? null : p.k.ketuk.find((x) => x.kotak && waktu >= x.mulai && waktu < x.t - 0.04);
  const daerah = p.sorot ?? tombol?.kotak;
  let lingkar = null, label = null;
  if (daerah && d >= 0.25) {
    const lebih = 14;
    const x0 = Math.max(ox - 4, ox + daerah.x * s - geserX - lebih), y0 = Math.max(oy - 4, oy + daerah.y * s - geserY - lebih);
    const x1 = Math.min(ox + w + 4, ox + (daerah.x + daerah.w) * s - geserX + lebih), y1 = Math.min(oy + h + 4, oy + (daerah.y + daerah.h) * s - geserY + lebih);
    if (x1 - x0 > 30 && y1 - y0 > 30) {
      lingkar = { x: x0, y: y0, w: x1 - x0, h: y1 - y0, k: jepit((d - 0.25) / 0.45) };
      if (p.label) label = { teks: p.label, bawah: p.bawah, kotak: lingkar, masuk: jepit((d - 0.4) / 0.35) };
    }
  }
  const ketuk = p.k.ketuk.find((x) => !x.tanpaKlik && waktu >= x.t && waktu < x.t + 0.4 && x.t >= p.dari - 0.1);
  let sentuh = null;
  if (ketuk) {
    const x = ox + ketuk.x * s - geserX, y = oy + ketuk.y * s - geserY;
    if (x >= ox && x <= ox + w && y >= oy && y <= oy + h) sentuh = { x, y, k: (waktu - ketuk.t) / 0.4 };
  }
  return {
    src: fotoPada(p.k, waktu, folder),
    bingkai: { x: ox - T, y: oy - T, w: w + 2 * T, h: h + 2 * T },
    foto: { x: -geserX, y: -geserY, w: css.lebar * s, h: css.tinggi * s },
    lingkar, label, sentuh,
  };
}

/** Keadaan panggung pada detik `T` video. */
export function keadaan(garis, T, folder, klip) {
  let i = 0;
  while (i + 1 < garis.adegan.length && T >= garis.adegan[i + 1].mulai - 1e-6) i += 1;
  const a = garis.adegan[i];
  const tNyata = Math.max(0, T - a.mulai);
  const t = tNyata / a.skala;
  const sisa = a.lama - tNyata;
  const gambar = Object.fromEntries(Object.entries(a.gambar ?? {}).map(([n, [nama, d]]) => [n, fotoPada(klip[nama], d, folder)]));
  return {
    adegan: i, t, tNyata, sisa, T, latar: a.latar, judul: a.judul, khusus: a.khusus, opsi: a.opsi ?? {}, chip: a.chip,
    momo: a.momo ?? [], balon: a.balon,
    misi: a.nomor ? { nama: `Mission ${a.nomor}`, nomor: a.nomor, jumlah: garis.jumlah, selesai: a.nomor - 1, penuh: false } : null,
    hadiah: a.hadiah && sisa <= LAMA_HADIAH ? { t: LAMA_HADIAH - sisa, teks: a.hadiah } : null,
    gambar, layar: isiLayar(a, t, folder),
  };
}

/** Kekerasan narasi yang dituju (RMS bagian yang berbunyi); tiap baris disamakan ke angka ini. */
const RMS_NARASI = 0.16;
const db = (rms) => 20 * Math.log10(rms || 1e-9);

/** RMS sampel yang berbunyi saja (hening di awal, ujung, dan antar kalimat tidak dihitung). */
function rmsBunyi(data) {
  let jumlah = 0, n = 0;
  for (const v of data) if (Math.abs(v) > 0.01) { jumlah += v * v; n += 1; }
  return Math.sqrt(jumlah / Math.max(1, n));
}

/**
 * Lagu (mengecil saat narasi), efek, bunyi aplikasi, dan narasi menjadi satu WAV. Mengembalikan ukuran tiap baris
 * narasi: kekerasannya (`narasiDb`) dan selisihnya terhadap musik dan efek di waktu yang sama (`selisihDb`).
 */
export function tulisSuara(garis, durasi, berkas) {
  const lagu = buatLagu(durasi, garis.bagian);
  let puncak = 0;
  for (const kanal of lagu) for (const v of kanal) puncak = Math.max(puncak, Math.abs(v));
  const n = lagu[0].length;
  const kecilLagu = amplopMusik(n, garis.narasi, 0.2);
  const kecilEfek = amplopMusik(n, garis.narasi, 0.55);
  const efek = [new Float32Array(n), new Float32Array(n)];
  for (const s of garis.bunyi) {
    if (EFEK_ANAK[s.nama]) { EFEK_ANAK[s.nama](efek, s.t); continue; }
    const data = bacaWav(path.join(PROYEK, 'public/sounds', `${s.nama}.wav`));
    const awal = Math.round(s.t * LAJU);
    for (let i = 0; i < data.length && awal + i < n; i += 1) {
      const v = data[i] / 32768 * 0.34;
      efek[0][awal + i] += v;
      efek[1][awal + i] += v;
    }
  }
  const campur = [0, 1].map((c) => lagu[c].map((v, i) => v * (0.5 / puncak) * kecilLagu[i] + efek[c][i] * 0.6 * kecilEfek[i]));
  const ukur = garis.narasi.map(({ id, t, data }) => {
    const rms = rmsBunyi(data);
    const awal = Math.round(t * LAJU), kali = rms ? RMS_NARASI / rms : 0;
    let latar = 0;
    const akhir = Math.min(n, awal + data.length);
    for (let i = awal; i < akhir; i += 1) latar += (campur[0][i] ** 2 + campur[1][i] ** 2) / 2;
    latar = Math.sqrt(latar / Math.max(1, akhir - awal));
    for (let i = 0; i < data.length && awal + i < n; i += 1) {
      campur[0][awal + i] += data[i] * kali;
      campur[1][awal + i] += data[i] * kali;
    }
    return { id, t, narasiDb: db(rms * kali), selisihDb: db(rms * kali) - db(latar) };
  });
  // Puncak dibulatkan lembut supaya tidak pernah pecah.
  for (const kanal of campur) for (let i = 0; i < n; i += 1) kanal[i] = Math.tanh(kanal[i]);
  fs.writeFileSync(berkas, keWav(campur, 0.89));
  return ukur;
}

/** `tambahan`: skrip yang dijalankan sesudah panggung siap (dipakai versi Story untuk menata ulang zona aman). */
const bukaPanggung = async (tambahan) => {
  const chrome = await bukaChrome({ lebar: 1080, tinggi: 1920, skala: 1 });
  await chrome.kirim('Page.navigate', { url: pathToFileURL(path.join(SINI, 'panggung-anak.html')).href });
  await tunggu('panggung siap', () => chrome.jalankan('typeof gambar === "function" && typeof LATAR === "object"'));
  if (tambahan) await chrome.jalankan(tambahan);
  return chrome;
};

/** Memotret bingkai pada detik-detik tertentu saja (PNG), untuk memeriksa tata letak tanpa merakit video. */
export async function cuplik(garis, detik, klip, folder, tujuan, tambahan) {
  fs.mkdirSync(tujuan, { recursive: true });
  const chrome = await bukaPanggung(tambahan);
  const temuan = [];
  try {
    for (const T of detik) {
      await chrome.jalankan(`gambar(${JSON.stringify(keadaan(garis, T, folder, klip))})`);
      temuan.push(...(await chrome.jalankan('periksa()')).map((s) => `detik ${T}: ${s}`));
      const { data } = await chrome.kirim('Page.captureScreenshot', { format: 'png' });
      fs.writeFileSync(path.join(tujuan, `t${T.toFixed(1)}.png`), Buffer.from(data, 'base64'));
    }
  } finally {
    await chrome.tutup();
  }
  return temuan;
}

/** Membuat satu MP4. Mengembalikan temuan pemeriksaan zona aman (daftar kosong = bersih). */
export async function susunAnak(nama, garis, klip, folder, keluar, tambahan) {
  const total = Math.round(garis.durasi * FPS);
  const dirBingkai = path.join(folder, `bingkai-anak-${nama}`);
  fs.rmSync(dirBingkai, { recursive: true, force: true });
  fs.mkdirSync(dirBingkai, { recursive: true });
  console.log(`${nama}: ${garis.durasi.toFixed(1)} detik, ${total} bingkai, ${garis.narasi.length}/${garis.adegan.length} adegan bersuara`);

  const bingkai = Array.from({ length: total }, (_, n) => ({ file: path.join(dirBingkai, `${String(n).padStart(5, '0')}.jpg`), n: 1 }));
  const temuan = new Map();
  let berikut = 0;
  const potret = async () => {
    const chrome = await bukaPanggung(tambahan);
    try {
      while (berikut < total) {
        const n = berikut++;
        const k = keadaan(garis, n / FPS, folder, klip);
        await chrome.jalankan(`gambar(${JSON.stringify(k)})`);
        // Zona aman diperiksa tiap seperlima detik, sesudah animasi masuk selesai.
        if (n % 6 === 0 && k.t > 0.8) {
          for (const s of await chrome.jalankan('periksa()')) {
            const kunci = `${garis.adegan[k.adegan].id}: ${s.replace(/ (keluar zona|\().*$/, ' $1')}`;
            if (!temuan.has(kunci)) temuan.set(kunci, `${garis.adegan[k.adegan].id} (detik ${(n / FPS).toFixed(1)}): ${s}`);
          }
        }
        const { data } = await chrome.kirim('Page.captureScreenshot', { format: 'jpeg', quality: 92 });
        fs.writeFileSync(bingkai[n].file, Buffer.from(data, 'base64'));
        if (n % 900 === 0) console.log(`  bingkai ${n}/${total}`);
      }
    } finally {
      await chrome.tutup();
    }
  };
  await Promise.all(Array.from({ length: PEKERJA }, potret));

  const suara = path.join(folder, `anak-${nama}.wav`);
  const ukur = tulisSuara(garis, total / FPS, suara);
  if (ukur.length) {
    const lemah = ukur.reduce((a, b) => (b.selisihDb < a.selisihDb ? b : a));
    console.log(`narasi di atas musik dan efek: paling kecil ${lemah.selisihDb.toFixed(1)} dB (${lemah.id})`);
  }
  const daftar = path.join(folder, `anak-${nama}.json`);
  fs.mkdirSync(path.dirname(keluar), { recursive: true });
  fs.writeFileSync(daftar, JSON.stringify({ fps: FPS, lebar: 1080, tinggi: 1920, bingkai, suara, keluar, kanal: 2, bitrate: 4_000_000 }));
  execFileSync('/usr/bin/swift', ['-suppress-warnings', path.join(SINI, 'rakit.swift'), daftar], { stdio: 'inherit' });
  return [...temuan.values()];
}
