// Pembuat video Cilukata Web (30 fps, H.264 + AAC):
//   promosi  : lanskap 1920x1080, tiga perangkat, lagu latar buatan sendiri (iklan.mjs)
//   tutorial : tegak 1080x1920, layar HP berlangkah, lagu latar pelan dan efek suara (susun.mjs)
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
import { susunIklan } from './iklan.mjs';
import { PROMOSI, TUTORIAL } from './naskah.mjs';
import { rekamIklan } from './rekam-iklan.mjs';
import { rekamTutorial } from './rekam-tutorial.mjs';
import { susun } from './susun.mjs';

const PROYEK = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const folder = path.resolve(process.env.VIDEO_TMP ?? path.join(os.tmpdir(), 'cilukata-video'));
/** Tiap video punya perekam, berkas klip, dan penyusunnya sendiri. */
const VIDEO = {
  promosi: { naskah: PROMOSI, klip: 'klip-iklan.json', rekam: rekamIklan, susun: (keluar) => susunIklan(PROMOSI, folder, keluar) },
  tutorial: { naskah: TUTORIAL, klip: 'klip.json', rekam: rekamTutorial, susun: (keluar) => susun('tutorial', TUTORIAL, folder, keluar) },
};
const minta = process.argv.slice(2).filter((a) => a !== '--rekam');
const nama = minta.length ? minta : Object.keys(VIDEO);

if (nama.some((n) => !VIDEO[n])) throw new Error('Nama video: promosi atau tutorial.');
for (const n of nama) {
  const v = VIDEO[n];
  if (process.argv.includes('--rekam') || !fs.existsSync(path.join(folder, v.klip))) {
    fs.rmSync(path.join(folder, v.klip), { force: true });
    await v.rekam(folder);
  }
  await v.susun(path.join(PROYEK, 'promosi', `cilukata-${n}.mp4`));
}
process.exit(0);
