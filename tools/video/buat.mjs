// Pembuat video promosi dan tutorial Cilukata Web (tegak 1080x1920, 30 fps, H.264, efek suara aplikasi saja).
// Butuh: macOS, Google Chrome terpasang, /usr/bin/swift, Node 20. Tidak mengunduh apa pun.
//
// Pemakaian:  node --experimental-websocket tools/video/buat.mjs [promosi|tutorial ...] [--rekam]
//   tanpa nama  : keduanya
//   --rekam     : rekam ulang layar situs (bawaan: pakai rekaman yang masih ada di folder sementara)
// Folder sementara: VIDEO_TMP, atau <tmp>/cilukata-video. Hasil: promosi/cilukata-<nama>.mp4
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { PROMOSI, TUTORIAL } from './naskah.mjs';
import { rekamSemua } from './rekam.mjs';
import { susun } from './susun.mjs';

const PROYEK = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const folder = path.resolve(process.env.VIDEO_TMP ?? path.join(os.tmpdir(), 'cilukata-video'));
const NASKAH = { promosi: PROMOSI, tutorial: TUTORIAL };
const minta = process.argv.slice(2).filter((a) => a !== '--rekam');
const nama = minta.length ? minta : Object.keys(NASKAH);

if (nama.some((n) => !NASKAH[n])) throw new Error('Nama video: promosi atau tutorial.');
if (process.argv.includes('--rekam') || !fs.existsSync(path.join(folder, 'klip.json'))) {
  fs.rmSync(path.join(folder, 'klip.json'), { force: true });
  await rekamSemua(folder);
}
for (const n of nama) await susun(n, NASKAH[n], folder, path.join(PROYEK, 'promosi', `cilukata-${n}.mp4`));
process.exit(0);
