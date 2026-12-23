// Suara Mandarin untuk adegan "jawab pakai suara": Kokoro yang sudah terpasang (suara zf_/zm_, lisensi Apache-2.0).
// kokoro-js hanya bisa mengeja bahasa Inggris, jadi fonem Mandarin (IPA + tanda nada ↗ ↓ ↘ →) ditulis tangan di sini.
// Pemakaian:  node tools/video/buat-ucapan.mjs   ->  tools/video/suara-ucap/ucap-*.wav
import fs from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const SINI = path.dirname(fileURLToPath(import.meta.url));
const MESIN = path.resolve(process.env.SUARA_MESIN ?? path.join(SINI, '../../../Cilukata-Suara-Mesin/mesin'));
const UCAPAN = {
  'ucap-anak1': ['zm_yunxia', 'ni↗ xa↓u!'], // 你好 (nada ke-3 pertama naik)
  'ucap-teman1': ['zf_xiaoyi', 'ni↗ xa↓u!'],
  'ucap-anak2': ['zm_yunxia', 'wo↓ ʂɨ↘ a→n ti↗.'], // 我是安迪
  'ucap-teman2': ['zf_xiaoyi', 'wo↓ ʂɨ↘ ɕjʊ↗ŋ ɕjʊŋ. ni↗ xa↓u ma?'], // 我是熊熊。你好吗？
};

const butuh = createRequire(path.join(MESIN, 'package.json'));
const muat = (nama, cjs, esm) => import(pathToFileURL(butuh.resolve(nama).replace(cjs, esm)).href);
const { KokoroTTS } = await muat('kokoro-js', /kokoro\.cjs$/, 'kokoro.js');
const { env } = await muat('@huggingface/transformers', /\.cjs$/, '.mjs');
env.localModelPath = path.join(MESIN, '../model') + path.sep;
env.allowRemoteModels = false;
const tts = await KokoroTTS.from_pretrained('onnx-community/Kokoro-82M-v1.0-ONNX', { dtype: 'q8', device: 'cpu' });

fs.mkdirSync(path.join(SINI, 'suara-ucap'), { recursive: true });
for (const [id, [suara, fonem]] of Object.entries(UCAPAN)) {
  const { input_ids } = tts.tokenizer(fonem, { truncation: true });
  // Token awal dan akhir ditambahkan sendiri; sisanya satu per lambang, jadi lambang yang tak dikenal ketahuan.
  if (input_ids.dims.at(-1) !== [...fonem].length + 2) console.log(`  ${id}: ada lambang yang dibuang (${input_ids.dims.at(-1) - 2}/${[...fonem].length})`);
  const audio = await tts.generate_from_ids(input_ids, { voice: suara, speed: 0.85 });
  await audio.save(path.join(SINI, 'suara-ucap', `${id}.wav`));
  console.log(`${id}  ${(audio.audio.length / audio.sampling_rate).toFixed(1)} dtk`);
}
