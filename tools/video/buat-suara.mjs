// Membuat suara narasi video anak (versi 3) dari narasi-anak.json ke tools/video/suara/<id>.wav, memakai Kokoro
// (kokoro-js) yang SUDAH terpasang di komputer ini. Tidak mengunduh apa pun: model hanya dibaca dari folder lokal.
//
// Pemakaian:  node tools/video/buat-suara.mjs [id ...]     (tanpa id: semua baris)
// Berkas narasi lain: NARASI=narasi-story.json (beserta SUARA_DIR sendiri).
// Folder mesin: SUARA_MESIN, atau ../Cilukata-Suara-Mesin/mesin di sebelah folder proyek; model di ../model darinya.
// Kolom `ucapan` (bila ada) adalah ejaan fonetik yang dibacakan; `teks` tetap yang tampil di naskah.
import fs from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { periksaSuara } from './suara-anak.mjs';

const SINI = path.dirname(fileURLToPath(import.meta.url));
const MESIN = path.resolve(process.env.SUARA_MESIN ?? path.join(SINI, '../../../Cilukata-Suara-Mesin/mesin'));
const KELUAR = path.resolve(process.env.SUARA_DIR ?? path.join(SINI, 'suara'));
/** "laki" adalah suara Momo. */
const SUARA = { perempuan: 'af_heart', laki: 'am_michael' };

const narasi = JSON.parse(fs.readFileSync(path.join(SINI, process.env.NARASI ?? 'narasi-anak.json'), 'utf8'));
const minta = process.argv.slice(2);
const baris = minta.length ? narasi.filter((n) => minta.includes(n.id)) : narasi;
if (baris.length !== (minta.length || narasi.length)) throw new Error('Ada id yang tidak ada di berkas narasi.');

// Kedua paket diambil lewat jalur ESM yang sama, supaya pengaturan `env` berlaku pada pustaka yang dipakai Kokoro.
const butuh = createRequire(path.join(MESIN, 'package.json'));
const muat = (nama, cjs, esm) => import(pathToFileURL(butuh.resolve(nama).replace(cjs, esm)).href);
const { KokoroTTS } = await muat('kokoro-js', /kokoro\.cjs$/, 'kokoro.js');
const { env } = await muat('@huggingface/transformers', /\.cjs$/, '.mjs');
env.localModelPath = path.join(MESIN, '../model') + path.sep;
env.allowRemoteModels = false;
const tts = await KokoroTTS.from_pretrained('onnx-community/Kokoro-82M-v1.0-ONNX', { dtype: 'q8', device: 'cpu' });

fs.mkdirSync(KELUAR, { recursive: true });
const gagal = [];
for (const n of baris) {
  const berkas = path.join(KELUAR, `${n.id}.wav`);
  fs.rmSync(berkas, { force: true });
  try {
    const audio = await tts.generate(n.ucapan ?? n.teks, { voice: SUARA[n.suara], speed: Number(process.env.KECEPATAN ?? 1) });
    await audio.save(berkas);
    const { lama, salah } = periksaSuara(berkas, n.ucapan ?? n.teks);
    if (salah.length) gagal.push(`${n.id}: ${salah.join(', ')}`);
    console.log(`${n.id}  ${lama.toFixed(1)} dtk${salah.length ? '  PERIKSA' : ''}`);
  } catch (galat) {
    gagal.push(`${n.id}: ${galat.message}`);
  }
}
console.log(gagal.length ? `GAGAL ${gagal.length}:\n  ${gagal.join('\n  ')}` : `semua ${baris.length} suara jadi dan lolos pemeriksaan`);
// Tanpa process.exit: pustaka model macet saat ditutup paksa (mutex lock failed).
process.exitCode = gagal.length ? 1 : 0;
