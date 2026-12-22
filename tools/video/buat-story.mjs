// Pembuat video promosi Instagram Story (tegak 1080x1920, 30 fps, H.264 + AAC, di bawah 60 detik), memakai alat video
// anak. Tidak mengunduh apa pun.
//
// Pemakaian:  SUARA_DIR=tools/video/suara-story NARASI=narasi-story.json node tools/video/buat-suara.mjs
//             node --experimental-websocket tools/video/buat-story.mjs [--rekam] [--cuplik=0,5,12]
//   --rekam  : rekam ulang layar situs (bawaan: pakai klip-anak.json yang ada di folder sementara)
//   --cuplik : hanya potret detik-detik itu ke <folder sementara>/cuplik-story/
// Folder sementara: VIDEO_TMP, atau <tmp>/cilukata-video-anak. Hasil: promosi/story/cilukata-story.mp4 dan
// story-1.mp4 .. story-3.mp4. Keluar dengan kode 2 bila zona aman atau lama video tidak memenuhi syarat.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { STORY } from './naskah-story.mjs';
import { rekamAnak } from './rekam-anak.mjs';
import { muatSuara } from './suara-anak.mjs';
import { FPS, cuplik, garisWaktu, susunAnak } from './susun-anak.mjs';

const SINI = path.dirname(fileURLToPath(import.meta.url));
const folder = path.resolve(process.env.VIDEO_TMP ?? path.join(os.tmpdir(), 'cilukata-video-anak'));
const folderSuara = path.resolve(process.env.SUARA_DIR ?? path.join(SINI, 'suara-story'));
const folderHasil = path.resolve(process.env.VIDEO_KELUAR ?? path.join(SINI, '../../promosi/story'));
const PANGGUNG = fs.readFileSync(path.join(SINI, 'panggung-story.js'), 'utf8');

/** Potongan WAV PCM 16-bit dua kanal (dari keWav) antara dua detik, dengan ujung dipudarkan 20 ms. */
function potongWav(wav, mulai, akhir, laju = 44100) {
  const data = Buffer.from(wav.subarray(44 + Math.round(mulai * laju) * 4, 44 + Math.round(akhir * laju) * 4));
  const n = data.length / 4, pudar = Math.round(0.02 * laju);
  for (let i = 0; i < n; i += 1) {
    const k = Math.min(1, i / pudar, (n - i) / pudar);
    if (k < 1) for (const c of [0, 2]) data.writeInt16LE(Math.round(data.readInt16LE(i * 4 + c) * k), i * 4 + c);
  }
  const kepala = Buffer.from(wav.subarray(0, 44));
  kepala.writeUInt32LE(36 + data.length, 4);
  kepala.writeUInt32LE(data.length, 40);
  return Buffer.concat([kepala, data]);
}

/** story-1.mp4 dst: bingkai dan suara video utuh, dipotong di awal adegan bertanda `bagian`. */
function potongBagian(garis) {
  const utuh = JSON.parse(fs.readFileSync(path.join(folder, 'anak-story.json'), 'utf8'));
  const wav = fs.readFileSync(utuh.suara);
  const batas = [...garis.adegan.filter((a) => a.bagian).map((a) => Math.ceil(a.mulai * FPS - 1e-6)), utuh.bingkai.length];
  return batas.slice(0, -1).map((dari, i) => {
    const sampai = batas[i + 1], nama = `story-${i + 1}`;
    const suara = path.join(folder, `${nama}.wav`), daftar = path.join(folder, `${nama}.json`);
    fs.writeFileSync(suara, potongWav(wav, dari / FPS, sampai / FPS));
    fs.writeFileSync(daftar, JSON.stringify({ ...utuh, bingkai: utuh.bingkai.slice(dari, sampai), suara, keluar: path.join(folderHasil, `${nama}.mp4`) }));
    execFileSync('/usr/bin/swift', ['-suppress-warnings', path.join(SINI, 'rakit.swift'), daftar], { stdio: 'inherit' });
    return (sampai - dari) / FPS;
  });
}

const pilihan = process.argv.slice(2);
const rekaman = path.join(folder, 'klip-anak.json');
if (pilihan.includes('--rekam') || !fs.existsSync(rekaman)) await rekamAnak(folder);
const klip = JSON.parse(fs.readFileSync(rekaman, 'utf8'));
const suara = muatSuara(folderSuara, STORY.map((a) => a.id));
if (suara.size !== STORY.length) throw new Error(`Suara narasi kurang (${suara.size}/${STORY.length}) di ${folderSuara}`);
const garis = garisWaktu(STORY, klip, suara);
const salah = [];
if (garis.durasi < 40 || garis.durasi > 55) salah.push(`lama ${garis.durasi.toFixed(1)} detik, di luar 40-55`);
console.log(`lama ${garis.durasi.toFixed(2)} detik; adegan: ${garis.adegan.map((a) => `${a.id}@${a.mulai.toFixed(1)}(${a.lama.toFixed(1)})`).join(' ')}`);
const detik = pilihan.find((a) => a.startsWith('--cuplik='))?.slice('--cuplik='.length).split(',').map(Number);
if (detik) {
  salah.push(...await cuplik(garis, detik, klip, folder, path.join(folder, 'cuplik-story'), PANGGUNG));
} else {
  salah.push(...await susunAnak('story', garis, klip, folder, path.join(folderHasil, 'cilukata-story.mp4'), PANGGUNG));
  const lama = potongBagian(garis);
  console.log(`potongan: ${lama.map((d) => `${d.toFixed(2)} detik`).join(', ')}`);
  lama.forEach((d, i) => { if (d > 15) salah.push(`story-${i + 1} ${d.toFixed(2)} detik, lebih dari 15`); });
}
console.log(salah.length ? `PERIKSA:\n  ${salah.join('\n  ')}` : 'lama dan zona aman: tidak ada temuan');
process.exit(salah.length ? 2 : 0);
