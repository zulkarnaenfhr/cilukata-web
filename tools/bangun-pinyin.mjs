// Membuat tabel pinyin per aksara Hanzi (public/data/pinyin.json) dari hanzi.sqlite milik repo iOS.
// Tabel dipakai penilai ucapan (`SpeechGrader`) dan untuk menulis pinyin nama Mandarin pelajar.
// Repo iOS hanya DIBACA (sqlite dibuka dengan -readonly).
//
// Pemakaian:  node tools/bangun-pinyin.mjs [--sumber <folder repo iOS>]
//
// Bentuk keluaran: { versi: 1, asal: {...}, suku: { "nǐ": "你妳...", ... } }
// Satu aksara hanya muncul sekali, di bawah bacaan pertama di kolom `chars.py` (bacaan paling umum).
// Dikelompokkan per suku kata supaya berkasnya kecil (puluhan KB).
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const folderProyek = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SUMBER_BAWAAN = '/Users/zulkarnaenfhr/Belajar/Mandarin';
const SQLITE = 'MandarinApp/Sources/Resources/hanzi.sqlite';
export const BERKAS_KELUARAN = 'public/data/pinyin.json';

/** True bila karakter berada di rentang aksara Han yang dipakai penilai (sama dengan SpeechGrader.swift). */
function adalahHanzi(ch) {
  const kode = ch.codePointAt(0);
  return kode >= 0x3400 && kode <= 0x9fff;
}

/**
 * Mengubah baris "aksara<TAB>bacaan" dari sqlite menjadi tabel suku -> aksara.
 * Bacaan pertama (sebelum koma) yang berisi huruf dipakai; aksara bukan Hanzi atau tanpa bacaan dilewati.
 * @param {string[]} baris
 * @returns {Record<string, string>}
 */
export function susunTabel(baris) {
  /** @type {Map<string, string>} */
  const peta = new Map();
  for (const b of baris) {
    const [aksara, bacaan] = b.split('\t');
    if (!aksara || !bacaan || [...aksara].length !== 1 || !adalahHanzi(aksara)) continue;
    const pertama = bacaan.split(',')[0].trim().normalize('NFC');
    if (!/^\p{L}+$/u.test(pertama)) continue;
    peta.set(pertama, (peta.get(pertama) ?? '') + aksara);
  }
  const keluar = {};
  for (const suku of [...peta.keys()].sort()) keluar[suku] = [...peta.get(suku)].sort().join('');
  return keluar;
}

/** Membaca sqlite lewat program `sqlite3` (sudah ada di macOS), hanya-baca. */
function bacaBaris(berkas) {
  const teks = execFileSync('sqlite3', ['-readonly', '-separator', '\t', berkas, 'SELECT ch, py FROM chars ORDER BY ch'], {
    encoding: 'utf8', maxBuffer: 64 * 1024 * 1024,
  });
  return teks.split('\n').filter(Boolean);
}

/** Titik masuk. */
function utama() {
  const i = process.argv.indexOf('--sumber');
  const sumber = i >= 0 ? process.argv[i + 1] : SUMBER_BAWAAN;
  const berkas = path.join(sumber, SQLITE);
  const suku = susunTabel(bacaBaris(berkas));
  const jumlah = Object.values(suku).reduce((n, s) => n + [...s].length, 0);
  const sidik = createHash('sha256').update(fs.readFileSync(berkas)).digest('hex');
  const isi = { versi: 1, asal: { berkas: 'hanzi.sqlite', sha256: sidik, aksara: jumlah }, suku };
  const tujuan = path.join(folderProyek, BERKAS_KELUARAN);
  fs.writeFileSync(tujuan, JSON.stringify(isi));
  console.log(`${BERKAS_KELUARAN}: ${jumlah} aksara, ${Object.keys(suku).length} suku kata, ${fs.statSync(tujuan).size} byte`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) utama();
