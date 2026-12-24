// Merekam suara bahasa Inggris (Kokoro-82M, Apache-2.0, jalan di Mac) ke public/suara/. Padanan `rekam.py`.
//
// Pakai (dari akar proyek):  node tools/suara/rekam-inggris.mjs <daftar.json>
// Mesin dan modelnya ada di luar repo: $MESIN_KOKORO (bawaan ~/Belajar/Cilukata-Suara-Mesin).
// Kalimat yang berkasnya sudah ada dilewati. Sesudahnya jalankan `rekam.py <daftar-penuh> 0` supaya rekaman.json utuh.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import os from 'node:os';
import path from 'node:path';

const MESIN = process.env.MESIN_KOKORO ?? path.join(os.homedir(), 'Belajar/Cilukata-Suara-Mesin');
const butuh = createRequire(path.join(MESIN, 'mesin/package.json'));
const { KokoroTTS } = butuh('kokoro-js');
butuh('@huggingface/transformers').env.localModelPath = `${MESIN}/model/`;
butuh('@huggingface/transformers').env.allowRemoteModels = false;

const PEMBICARA = { 'en-w': 'af_heart', 'en-p': 'am_michael' };
/** Kokoro membacakan lambangnya ("slash", "right arrow") dan catatan berbahasa Indonesia dalam kurung. */
const bacaan = (teks) => {
  const t = teks.replace(/\([^)]*\)|（[^）]*）/g, ' ').replace(/[→–—]|\//g, ', ').replace(/\s+/g, ' ').replace(/(\s*,)+/g, ',').replace(/^[\s,]+|[\s,]+$/g, '');
  return /[.!?…"”]$/.test(t) || !t ? t : `${t}.`;
};
const KECEPATAN = Number(process.env.KECEPATAN ?? 0.95);
const tts = await KokoroTTS.from_pretrained('onnx-community/Kokoro-82M-v1.0-ONNX', { dtype: 'q8', device: 'cpu' });
const belum = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'))
  .filter((x) => PEMBICARA[x.suara] && !fs.existsSync(`public/suara/${x.kunci}.m4a`));
const sementara = path.join(os.tmpdir(), `rekam-inggris-${process.pid}.wav`);
const gagal = [];
fs.mkdirSync('public/suara', { recursive: true });
for (const [i, x] of belum.entries()) {
  if (!bacaan(x.teks)) continue; // hanya catatan dalam kurung: tidak ada yang perlu dibacakan
  const { audio, sampling_rate: laju } = await tts.generate(bacaan(x.teks), { voice: PEMBICARA[x.suara], speed: KECEPATAN });
  const puncak = audio.reduce((m, v) => Math.max(m, Math.abs(v)), 0);
  if (puncak <= 0.05) gagal.push(x.teks);
  else {
    // Volume sama rata, dan ujungnya diberi sedikit hening supaya tidak terasa terpotong.
    const n = audio.length + Math.floor(laju / 8);
    const wav = Buffer.alloc(44 + n * 2);
    wav.write('RIFF', 0); wav.writeUInt32LE(36 + n * 2, 4); wav.write('WAVEfmt ', 8); wav.writeUInt32LE(16, 16);
    wav.writeUInt16LE(1, 20); wav.writeUInt16LE(1, 22); wav.writeUInt32LE(laju, 24); wav.writeUInt32LE(laju * 2, 28);
    wav.writeUInt16LE(2, 32); wav.writeUInt16LE(16, 34); wav.write('data', 36); wav.writeUInt32LE(n * 2, 40);
    for (let j = 0; j < audio.length; j++) wav.writeInt16LE(Math.round((audio[j] * 0.9 / puncak) * 32767), 44 + j * 2);
    fs.writeFileSync(sementara, wav);
    execFileSync('afconvert', [sementara, '-f', 'm4af', '-d', 'aac', '-b', '24000', `public/suara/${x.kunci}.m4a`]);
  }
  if ((i + 1) % 50 === 0 || i + 1 === belum.length) console.log(`${i + 1}/${belum.length} direkam, gagal ${gagal.length}`);
}
fs.rmSync(sementara, { force: true });
for (const teks of gagal.slice(0, 30)) console.log('GAGAL', teks);
