// Pembuat video promosi "Video Call + menulis" (tegak 1080x1920, 30 fps, H.264 + AAC), memakai alat video anak. Tidak
// mengunduh apa pun.
//
// Pemakaian:  SUARA_DIR=tools/video/suara-callwrite NARASI=narasi-callwrite.json node tools/video/buat-suara.mjs
//             node --experimental-websocket tools/video/buat-callwrite.mjs [--rekam] [--cuplik=0,5,12]
//   --rekam  : rekam ulang layar situs (bawaan: pakai klip-callwrite.json yang ada di folder sementara)
//   --cuplik : hanya potret detik-detik itu ke <folder sementara>/cuplik-callwrite/
// Folder sementara: VIDEO_TMP, atau <tmp>/cilukata-video-callwrite. Hasil: promosi/callwrite/cilukata-callwrite.mp4.
// Keluar dengan kode 2 bila lama video, porsi dua fitur, atau zona aman tidak memenuhi syarat.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { CALLWRITE } from './naskah-callwrite.mjs';
import { rekamCallwrite } from './rekam-callwrite.mjs';
import { muatSuara } from './suara-anak.mjs';
import { cuplik, garisWaktu, susunAnak } from './susun-anak.mjs';

const SINI = path.dirname(fileURLToPath(import.meta.url));
const folder = path.resolve(process.env.VIDEO_TMP ?? path.join(os.tmpdir(), 'cilukata-video-callwrite'));
const folderSuara = path.resolve(process.env.SUARA_DIR ?? path.join(SINI, 'suara-callwrite'));
const folderHasil = path.resolve(process.env.VIDEO_KELUAR ?? path.join(SINI, '../../promosi/callwrite'));
const PANGGUNG = fs.readFileSync(path.join(SINI, 'panggung-callwrite.js'), 'utf8');

const pilihan = process.argv.slice(2);
const rekaman = path.join(folder, 'klip-callwrite.json');
if (pilihan.includes('--rekam') || !fs.existsSync(rekaman)) await rekamCallwrite(folder);
const klip = JSON.parse(fs.readFileSync(rekaman, 'utf8'));
const suara = muatSuara(folderSuara, CALLWRITE.map((a) => a.id));
if (suara.size !== CALLWRITE.length) throw new Error(`Suara narasi kurang (${suara.size}/${CALLWRITE.length}) di ${folderSuara}`);
const garis = garisWaktu(CALLWRITE, klip, suara);
const salah = [];
const porsi = garis.adegan.reduce((j, a) => j + (a.fitur ? a.lama : 0), 0) / garis.durasi;
if (garis.durasi < 40 || garis.durasi > 55) salah.push(`lama ${garis.durasi.toFixed(1)} detik, di luar 40-55`);
if (porsi < 0.75) salah.push(`porsi Video Call dan menulis hanya ${(porsi * 100).toFixed(0)}%`);
console.log(`lama ${garis.durasi.toFixed(2)} detik, dua fitur ${(porsi * 100).toFixed(0)}%; adegan: ${garis.adegan.map((a) => `${a.id}@${a.mulai.toFixed(1)}(${a.lama.toFixed(1)})`).join(' ')}`);
const detik = pilihan.find((a) => a.startsWith('--cuplik='))?.slice('--cuplik='.length).split(',').map(Number);
if (detik) salah.push(...await cuplik(garis, detik, klip, folder, path.join(folder, 'cuplik-callwrite'), PANGGUNG));
else salah.push(...await susunAnak('callwrite', garis, klip, folder, path.join(folderHasil, 'cilukata-callwrite.mp4'), PANGGUNG));
console.log(salah.length ? `PERIKSA:\n  ${salah.join('\n  ')}` : 'lama, porsi, dan zona aman: tidak ada temuan');
process.exit(salah.length ? 2 : 0);
