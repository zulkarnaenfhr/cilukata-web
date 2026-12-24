// Plugin Vite untuk PWA tanpa pustaka tambahan: setelah build, menulis `dist/sw.js` dari `tools/sw.template.js` dengan
// daftar berkas yang harus disimpan offline dan nomor versi (hash isi semua berkas itu). Nomor versi berubah bila
// satu berkas saja berubah, jadi browser tahu ada versi baru dan kartu "versi baru tersedia" muncul.
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const folderTools = path.dirname(fileURLToPath(import.meta.url));

/**
 * Materi yang dipakai aplikasi saat jalan dan karena itu disimpan offline (berkas lain di data/ hanya dokumen atau milik
 * fase berikutnya). Materi Jepang tingkat lanjut (course_ja_n4.json dst.) sengaja tidak di sini: disimpan saat dipakai.
 */
export const DATA_OFFLINE = ['data/course.json', 'data/course_en.json', 'data/course_ja.json', 'data/pinyin.json', 'data/panggilan.json', 'data/panggilan_ja.json', 'data/cerita_vc.json'];

/**
 * Apakah sebuah berkas hasil build harus disimpan offline. `jalur` memakai garis miring dan relatif terhadap dist.
 * Disimpan: halaman, manifest, aset (js dan css), ikon, efek suara, teks lisensi, dan materi di DATA_OFFLINE.
 * Tidak: peta sumber (.map), sw.js sendiri, dan berkas data lain.
 */
export function perluOffline(jalur) {
  if (jalur === 'sw.js' || jalur.endsWith('.map') || path.basename(jalur).startsWith('.')) return false;
  if (jalur.startsWith('data/')) return DATA_OFFLINE.includes(jalur);
  return jalur === 'index.html' || jalur === 'manifest.webmanifest' || jalur === 'manifest.en.webmanifest' || /^(assets|icons|sounds|licenses|anime)\//.test(jalur);
}

/** Semua berkas di sebuah folder (jalur relatif dengan garis miring), terurut. */
export function daftarBerkas(folder, dasar = folder) {
  return fs.readdirSync(folder, { withFileTypes: true })
    .flatMap((e) => (e.isDirectory() ? daftarBerkas(path.join(folder, e.name), dasar) : [path.relative(dasar, path.join(folder, e.name)).split(path.sep).join('/')]))
    .sort();
}

/** Versi 12 huruf dari jalur dan isi semua berkas (tidak bergantung urutan atau waktu bangun). */
export function hitungVersi(folder, daftar) {
  const h = createHash('sha256');
  for (const jalur of daftar) h.update(jalur).update('\0').update(fs.readFileSync(path.join(folder, jalur))).update('\0');
  return h.digest('hex').slice(0, 12);
}

/** Mengisi kerangka service worker dengan versi dan daftar berkas. */
export function isiKerangka(kerangka, versi, daftar) {
  if (!kerangka.includes('__VERSI__') || !kerangka.includes('__DAFTAR__')) throw new Error('Kerangka sw.js tidak memuat penanda __VERSI__ dan __DAFTAR__');
  return kerangka.replace('__VERSI__', versi).replace('__DAFTAR__', JSON.stringify(daftar, null, 2));
}

/** Menulis `sw.js` ke folder hasil build. Mengembalikan versi dan daftar yang dipakai. */
export function tulisServiceWorker(folderHasil) {
  const daftar = daftarBerkas(folderHasil).filter(perluOffline);
  const versi = hitungVersi(folderHasil, daftar);
  const kerangka = fs.readFileSync(path.join(folderTools, 'sw.template.js'), 'utf8');
  fs.writeFileSync(path.join(folderHasil, 'sw.js'), isiKerangka(kerangka, versi, daftar));
  return { versi, daftar };
}

/** Plugin Vite: menulis sw.js setelah semua berkas build (termasuk salinan public/) ada di folder hasil. */
export function pwaPlugin() {
  let folderHasil = 'dist';
  return {
    name: 'cilukata-pwa',
    apply: 'build',
    configResolved(config) { folderHasil = path.resolve(config.root, config.build.outDir); },
    closeBundle() {
      const { versi, daftar } = tulisServiceWorker(folderHasil);
      console.log(`sw.js: versi ${versi}, ${daftar.length} berkas disimpan offline`);
    },
  };
}
