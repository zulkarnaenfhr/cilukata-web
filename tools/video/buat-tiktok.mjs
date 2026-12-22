// Pembuat video gaya TikTok (tegak 1080x1920, 30 fps, H.264 + AAC) sesuai docs/07-naskah-tiktok.md.
// Jalur terpisah dari buat.mjs (video versi 1), memakai alat rekam dan perakit yang sama.
// Butuh: macOS, Google Chrome terpasang, /usr/bin/swift, Node 20. Tidak mengunduh apa pun.
//
// Pemakaian:  node --experimental-websocket tools/video/buat-tiktok.mjs [promosi|tutorial ...] [--rekam]
//   tanpa nama  : keduanya
//   --rekam     : rekam ulang layar situs (bawaan: pakai rekaman yang masih ada di folder sementara)
// Folder sementara: VIDEO_TMP, atau <tmp>/cilukata-video. Hasil: promosi/cilukata-tiktok-<nama>.mp4
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { PROMOSI_TIKTOK, TUTORIAL_TIKTOK } from './naskah-tiktok.mjs';
import { rekamIklan } from './rekam-iklan.mjs';
import { rekamTiktok } from './rekam-tiktok.mjs';
import { rekamTutorial } from './rekam-tutorial.mjs';
import { susunTiktok } from './susun-tiktok.mjs';

const PROYEK = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const folder = path.resolve(process.env.VIDEO_TMP ?? path.join(os.tmpdir(), 'cilukata-video'));
const REKAMAN = { 'klip.json': rekamTutorial, 'klip-iklan.json': rekamIklan, 'klip-tiktok.json': rekamTiktok };
const VIDEO = {
  // Promosi menahan ketukan penuh sampai jawaban muncul (detik 2,5); tutorial lebih pelan supaya teks enak dibaca.
  promosi: { naskah: PROMOSI_TIKTOK, suara: { keras: 0.85, penuhDari: 2.5 } },
  tutorial: { naskah: TUTORIAL_TIKTOK, suara: { keras: 0.55, penuhDari: 0 } },
};

const minta = process.argv.slice(2).filter((a) => a !== '--rekam');
const nama = minta.length ? minta : Object.keys(VIDEO);
if (nama.some((n) => !VIDEO[n])) throw new Error('Nama video: promosi atau tutorial.');

const klip = {};
for (const [berkas, rekam] of Object.entries(REKAMAN)) {
  const jalur = path.join(folder, berkas);
  if (process.argv.includes('--rekam') || !fs.existsSync(jalur)) await rekam(folder);
  Object.assign(klip, JSON.parse(fs.readFileSync(jalur, 'utf8')));
}
for (const n of nama) {
  const potongan = await susunTiktok(n, VIDEO[n].naskah, klip, folder, path.join(PROYEK, 'promosi', `cilukata-tiktok-${n}.mp4`), VIDEO[n].suara);
  console.log(`batas potongan ${n}: ${[...new Set(potongan.map((t) => +t.toFixed(2)))].join(' ')}`);
}
process.exit(0);
