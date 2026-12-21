// Membuat ikon PNG aplikasi (public/icons/*.png) dari public/icons/ikon.svg memakai Chrome tanpa tampilan (headless)
// dan `sips` (bawaan macOS). Tidak ada unduhan: hanya program yang sudah terpasang di komputer. Hasil PNG di-commit, jadi skrip ini hanya
// perlu dijalankan lagi bila ikon.svg berubah.
//
// Pemakaian:  node tools/bangun-ikon.mjs [--chrome <jalur program Chrome>]
// Ukuran: 192 dan 512 (manifest), 180 (apple-touch-icon iOS), 32 (favicon).
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const folderProyek = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const CHROME_BAWAAN = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';

/** Ukuran PNG yang dibuat dan nama berkasnya. */
export const UKURAN_IKON = { 'ikon-512.png': 512, 'ikon-192.png': 192, 'ikon-180.png': 180, 'ikon-32.png': 32 };

/** Titik masuk. */
function utama() {
  const i = process.argv.indexOf('--chrome');
  const chrome = i >= 0 ? process.argv[i + 1] : CHROME_BAWAAN;
  if (!fs.existsSync(chrome)) throw new Error(`Chrome tidak ditemukan di ${chrome}. Beri jalurnya dengan --chrome.`);
  const sumber = path.join(folderProyek, 'public/icons/ikon.svg');
  // Profil Chrome sementara supaya Chrome yang sedang dipakai pemilik komputer tidak terganggu.
  const profil = fs.mkdtempSync(path.join(os.tmpdir(), 'cilukata-ikon-'));
  const besar = path.join(folderProyek, 'public/icons/ikon-512.png');
  try {
    // Chrome menolak jendela yang lebih kecil dari sekitar 500 px, jadi hanya 512 px yang digambar Chrome.
    const hasil = spawnSync(chrome, [
      '--headless=new', '--disable-gpu', '--hide-scrollbars', `--user-data-dir=${profil}`,
      '--window-size=512,512', `--screenshot=${besar}`, `file://${sumber}`,
    ], { encoding: 'utf8', timeout: 60_000 });
    if (hasil.status !== 0 || !fs.existsSync(besar)) throw new Error(`Gagal menggambar ikon: ${hasil.stderr}`);
    console.log(`ikon-512.png: 512x512, ${fs.statSync(besar).size} byte`);
    // Ukuran lain dikecilkan dari gambar 512 px dengan `sips` (program bawaan macOS).
    for (const [nama, ukuran] of Object.entries(UKURAN_IKON)) {
      if (ukuran === 512) continue;
      const tujuan = path.join(folderProyek, 'public/icons', nama);
      const kecil = spawnSync('sips', ['-z', String(ukuran), String(ukuran), besar, '--out', tujuan], { encoding: 'utf8' });
      if (kecil.status !== 0 || !fs.existsSync(tujuan)) throw new Error(`Gagal membuat ${nama}: ${kecil.stderr}`);
      console.log(`${nama}: ${ukuran}x${ukuran}, ${fs.statSync(tujuan).size} byte`);
    }
  } finally {
    fs.rmSync(profil, { recursive: true, force: true });
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) utama();
