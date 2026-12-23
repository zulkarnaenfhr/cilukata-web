// Pembuat video versi 4 (tegak 1080x1920, 30 fps, H.264 + AAC): promosi di bawah 1 menit dan tutorial lengkap.
// Tidak mengunduh apa pun.
//
// Pemakaian:  SUARA_DIR=tools/video/suara-v4 NARASI=narasi-v4.json node tools/video/buat-suara.mjs
//             node --experimental-websocket tools/video/buat-v4.mjs [promosi|tutorial] [--rekam] [--cuplik=0,5,12]
// Folder sementara: VIDEO_TMP, atau <tmp>/cilukata-video-v4. Hasil: promosi/versi-4/.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { PROMO_V4, TUTORIAL_V4 } from './naskah-v4.mjs';
import { rekamAnak } from './rekam-anak.mjs';
import { rekamCallwrite } from './rekam-callwrite.mjs';
import { rekamV4 } from './rekam-v4.mjs';
import { subtitle } from './subtitle.mjs';
import { muatSuara } from './suara-anak.mjs';
import { cuplik, garisWaktu, susunAnak } from './susun-anak.mjs';

const SINI = path.dirname(fileURLToPath(import.meta.url));
const folder = path.resolve(process.env.VIDEO_TMP ?? path.join(os.tmpdir(), 'cilukata-video-v4'));
const folderSuara = path.resolve(process.env.SUARA_DIR ?? path.join(SINI, 'suara-v4'));
const folderHasil = path.resolve(process.env.VIDEO_KELUAR ?? path.join(SINI, '../../promosi/versi-4'));
const NARASI = JSON.parse(fs.readFileSync(path.join(SINI, 'narasi-v4.json'), 'utf8'));
const baca = (nama) => fs.readFileSync(path.join(SINI, nama), 'utf8');
const BERKAS_KLIP = ['klip-anak.json', 'klip-callwrite.json', 'klip-v4.json'];

const pilihan = process.argv.slice(2);
if (pilihan.includes('--rekam') || BERKAS_KLIP.some((f) => !fs.existsSync(path.join(folder, f)))) {
  await rekamAnak(folder);
  await rekamCallwrite(folder);
  await rekamV4(folder);
}
const klip = Object.assign({}, ...BERKAS_KLIP.map((f) => JSON.parse(fs.readFileSync(path.join(folder, f), 'utf8'))));
const VIDEO = {
  promosi: { naskah: PROMO_V4, rentang: [40, 59], panggung: `${baca('panggung-callwrite.js')}\n${baca('panggung-v4.js')}`, berkas: 'cilukata-promo-v4.mp4' },
  tutorial: { naskah: TUTORIAL_V4, rentang: [120, 240], berkas: 'cilukata-tutorial-v4.mp4' },
};
const minta = pilihan.filter((a) => !a.startsWith('--'));
const detik = pilihan.find((a) => a.startsWith('--cuplik='))?.slice('--cuplik='.length).split(',').map(Number);
let bersih = true;
for (const n of minta.length ? minta : Object.keys(VIDEO)) {
  const { naskah, rentang, panggung, berkas } = VIDEO[n];
  const suara = muatSuara(folderSuara, naskah.map((a) => a.id));
  if (suara.size !== naskah.length) throw new Error(`Suara narasi kurang (${suara.size}/${naskah.length}) di ${folderSuara}`);
  const isi = n === 'promosi' ? naskah.map((a) => ({ ...a, opsi: { ...a.opsi, sub: subtitle(NARASI.find((x) => x.id === a.id).teks, suara.get(a.id)) } })) : naskah;
  const garis = garisWaktu(isi, klip, suara);
  const salah = [];
  if (garis.durasi < rentang[0] || garis.durasi > rentang[1]) salah.push(`lama ${garis.durasi.toFixed(1)} detik, di luar ${rentang.join('-')}`);
  console.log(`${n}: ${garis.durasi.toFixed(2)} detik; ${garis.adegan.map((a) => `${a.id}@${a.mulai.toFixed(1)}(${a.lama.toFixed(1)})`).join(' ')}`);
  salah.push(...(detik ? await cuplik(garis, detik, klip, folder, path.join(folder, `cuplik-${n}`), panggung)
    : await susunAnak(`v4-${n}`, garis, klip, folder, path.join(folderHasil, berkas), panggung)));
  console.log(salah.length ? `PERIKSA ${n}:\n  ${salah.join('\n  ')}` : `lama dan zona aman ${n}: tidak ada temuan`);
  bersih &&= !salah.length;
}
process.exit(bersih ? 0 : 2);
