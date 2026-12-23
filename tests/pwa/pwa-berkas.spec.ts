// Tes berkas PWA di public/ dan index.html: manifest, ikon (ukuran sebenarnya), warna sama dengan tema,
// dan penjaga agar berkas baru di public/ tidak terlupa diputuskan: disimpan offline atau sengaja tidak.
import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { ALL_LANGUAGES, languageInfo } from '@base/entity/app-language.model';
import { WARNA } from '@base/helper/constants/tema.constants';
import { daftarBerkas, DATA_OFFLINE, perluOffline } from '../../tools/pwa-plugin.mjs';

const PUBLIK = path.join(process.cwd(), 'public');
const baca = (jalur: string): string => fs.readFileSync(path.join(process.cwd(), jalur), 'utf8');

/** Lebar dan tinggi PNG dari bagian IHDR (bytes 16 sampai 24). */
function ukuranPng(berkas: string): [number, number] {
  const b = fs.readFileSync(berkas);
  expect(b.subarray(0, 8).toString('hex')).toBe('89504e470d0a1a0a');
  return [b.readUInt32BE(16), b.readUInt32BE(20)];
}

describe('manifest', () => {
  const m = JSON.parse(baca('public/manifest.webmanifest')) as {
    name: string; short_name: string; lang: string; start_url: string; scope: string; display: string;
    background_color: string; theme_color: string; icons: { src: string; sizes: string; type: string; purpose: string }[];
  };

  it('nama, bahasa, tampil seperti aplikasi, dan alamat relatif (bisa ditaruh di folder mana pun)', () => {
    expect(m.name).toBe('Cilukata');
    expect(m.short_name).toBe('Cilukata');
    expect(m.lang).toBe('id');
    expect(m.display).toBe('standalone');
    expect(m.start_url).toBe('./');
    expect(m.scope).toBe('./');
  });

  it('warna latar dan tema sama dengan tema aplikasi dan dengan meta theme-color di index.html', () => {
    expect(m.background_color.toLowerCase()).toBe(WARNA.latar.toLowerCase());
    expect(m.theme_color.toLowerCase()).toBe(WARNA.pilihan.toLowerCase());
    expect(baca('index.html')).toContain(`<meta name="theme-color" content="${m.theme_color}" />`);
  });

  it('ikon ada, ukuran PNG sama dengan yang tertulis, ada ukuran 192 dan 512 serta satu yang maskable', () => {
    for (const i of m.icons) {
      const [l, t] = ukuranPng(path.join(PUBLIK, i.src));
      expect(`${l}x${t}`, i.src).toBe(i.sizes);
      expect(i.type).toBe('image/png');
    }
    expect(m.icons.map((i) => i.sizes)).toEqual(expect.arrayContaining(['192x192', '512x512']));
    expect(m.icons.some((i) => i.purpose === 'maskable' && i.sizes === '512x512')).toBe(true);
  });
});

describe('ikon dan index.html', () => {
  it('ikon SVG berlatar warna tema dan semua PNG yang dibuat bangun-ikon ada dengan ukuran benar', () => {
    expect(baca('public/icons/ikon.svg')).toContain(`fill="${WARNA.pilihan}"`);
    for (const [nama, ukuran] of Object.entries({ 'ikon-512.png': 512, 'ikon-192.png': 192, 'ikon-180.png': 180, 'ikon-32.png': 32 })) {
      expect(ukuranPng(path.join(PUBLIK, 'icons', nama)), nama).toEqual([ukuran, ukuran]);
    }
  });

  it('index.html menautkan manifest, ikon layar utama iOS, dan meta aplikasi iOS dengan alamat relatif yang ada', () => {
    const html = baca('index.html');
    for (const tautan of ['<html lang="id">', '<link rel="manifest" href="./manifest.webmanifest" />', '<link rel="apple-touch-icon" href="./icons/ikon-180.png" />', '<meta name="apple-mobile-web-app-capable" content="yes" />']) {
      expect(html).toContain(tautan);
    }
    for (const m of html.matchAll(/href="\.\/([^"]+)"/g)) expect(fs.existsSync(path.join(PUBLIK, m[1]!)), m[1]).toBe(true);
  });
});

describe('isi public/ dan penyimpanan offline', () => {
  /** Berkas di public/ yang SENGAJA tidak disimpan offline (dokumen, asal salinan, atau milik fase berikutnya). */
  const SENGAJA_TIDAK = new Set(['_headers', 'data/ASAL.json', 'data/05-daftar-saring-anak.txt', 'data/06-daftar-saring-kamus.txt', 'data/kamus_anak.json', 'data/kamus_ja.json', 'data/goresan_ja.json', 'cek-mikrofon.html', 'privasi.html']);

  it('setiap berkas di public/ sudah diputuskan: disimpan offline atau ada di daftar "sengaja tidak"', () => {
    // Berkas tersembunyi (.gitkeep) hanya penanda folder.
    // Rekaman suara (suara/) diambil saat diputar, dengan suara perangkat sebagai cadangan.
    // Potongan kamus (data/kamus/), kamus Jepang (kamus_ja.json), dan materi Jepang tingkat lanjut disimpan saat dipakai oleh service worker, bukan pra-simpan.
    const belumDiputuskan = (daftarBerkas(PUBLIK) as string[]).filter((j) => !path.basename(j).startsWith('.') && !perluOffline(j) && !SENGAJA_TIDAK.has(j) && !j.startsWith('data/kamus/') && !j.startsWith('suara/') && !/^data\/course_ja_\w+\.json$/.test(j));
    expect(belumDiputuskan).toEqual([]);
  });

  it('semua materi yang dimuat aplikasi (kursus kedua bahasa dan tabel pinyin) ada di daftar offline dan nyata ada', () => {
    const dimuat = [...ALL_LANGUAGES.map((b) => `data/${languageInfo(b).courseFile}`), 'data/pinyin.json'];
    for (const j of dimuat) {
      expect(DATA_OFFLINE, j).toContain(j);
      expect(fs.existsSync(path.join(PUBLIK, j)), j).toBe(true);
    }
  });

  it('potongan kamus tidak ikut pra-simpan (puluhan MB), jadi jalur pelajaran tidak mengunduhnya', () => {
    const kamus = (daftarBerkas(PUBLIK) as string[]).filter((j) => j.startsWith('data/kamus/'));
    expect(kamus.length).toBeGreaterThan(100);
    expect(kamus.filter((j) => perluOffline(j))).toEqual([]);
  });

  it('teks lisensi data Hanzi ada dan bisa dibaca tanpa internet', () => {
    for (const n of ['ARPHICPL.TXT', 'LGPL.txt']) {
      expect(fs.existsSync(path.join(PUBLIK, 'licenses', n)), n).toBe(true);
      expect(perluOffline(`licenses/${n}`)).toBe(true);
    }
  });

  it('empat efek suara ikut disimpan offline', () => {
    for (const n of ['complete', 'correct', 'match', 'wrong']) expect(perluOffline(`sounds/${n}.wav`)).toBe(true);
  });
});
