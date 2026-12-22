// Pembuat video anak versi 3 (tegak 1080x1920, 30 fps, H.264 + AAC): promosi dan tutorial "hidden words" dengan Momo.
// Butuh: macOS, Google Chrome terpasang, /usr/bin/swift, Node 20. Tidak mengunduh apa pun.
//
// Pemakaian:  node --experimental-websocket tools/video/buat-anak.mjs [promosi|tutorial] [pilihan]
//   tanpa nama        : keduanya
//   --rekam           : rekam ulang layar situs (bawaan: pakai rekaman yang masih ada di folder sementara)
//   --naskah          : hanya tulis docs/08-naskah-anak-inggris.md dari naskah (tidak membuat video)
//   --cuplik=1,5.5,20 : hanya potret detik-detik itu ke <folder sementara>/cuplik-<nama>/ (periksa tata letak)
// Suara narasi: taruh tools/video/suara/<id adegan>.wav (daftar di narasi-anak.json); lama adegan mengikutinya.
// Folder sementara: VIDEO_TMP, atau <tmp>/cilukata-video. Hasil: promosi/versi-3/cilukata-kids-<nama>.mp4
// (SUARA_DIR dan VIDEO_KELUAR mengganti folder suara dan folder hasil, untuk percobaan.)
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { NARASI, PROMOSI_ANAK, TUTORIAL_ANAK } from './naskah-anak.mjs';
import { rekamIklan } from './rekam-iklan.mjs';
import { rekamTiktok } from './rekam-tiktok.mjs';
import { rekamTutorial } from './rekam-tutorial.mjs';
import { muatSuara } from './suara-anak.mjs';
import { cuplik, garisWaktu, susunAnak } from './susun-anak.mjs';

const SINI = path.dirname(fileURLToPath(import.meta.url));
const PROYEK = path.resolve(SINI, '../..');
const folder = path.resolve(process.env.VIDEO_TMP ?? path.join(os.tmpdir(), 'cilukata-video'));
const folderSuara = path.resolve(process.env.SUARA_DIR ?? path.join(SINI, 'suara'));
const folderHasil = path.resolve(process.env.VIDEO_KELUAR ?? path.join(PROYEK, 'promosi/versi-3'));
const REKAMAN = { 'klip.json': rekamTutorial, 'klip-iklan.json': rekamIklan, 'klip-tiktok.json': rekamTiktok };
const VIDEO = {
  promosi: { judul: 'Video 1: promosi', naskah: PROMOSI_ANAK, rentang: [75, 100] },
  tutorial: { judul: 'Video 2: tutorial (nine missions)', naskah: TUTORIAL_ANAK, rentang: [180, 240] },
};

/** Dokumen naskah, dibuat dari naskah dan daftar narasi supaya tidak pernah berbeda. */
function tulisNaskah() {
  const menit = (d) => `${Math.floor(d / 60)}:${String(Math.floor(d % 60)).padStart(2, '0')}`;
  const layar = (a) => {
    const teks = a.judul.map((b) => b.kata.map((x) => x.isi).join(' ')).join(' / ');
    const lain = [
      ...(a.layar ?? []).map((s) => s.label).filter(Boolean).map((s) => `label "${s}"`),
      ...(a.balon ?? []).map((x) => `"${x.teks}"`),
      ...(a.chip ? [a.chip.teks.replace('&nbsp;|&nbsp;', '|').replaceAll('&nbsp;', '')] : []),
      ...(a.opsi?.isi ?? []).map((x) => x.replaceAll('<br>', ' ')),
      ...(a.opsi?.arti ? [a.opsi.arti] : []),
      ...(a.hadiah ? [a.hadiah] : []),
    ];
    return `${teks}${lain.length ? `<br>${[...new Set(lain)].join('; ')}` : ''}`.replaceAll('|', '\\|');
  };
  const bagian = Object.values(VIDEO).map(({ judul, naskah }) => {
    let t = 0;
    const baris = naskah.map((a) => {
      const n = NARASI.find((x) => x.id === a.id);
      const b = `| ${menit(t)} | ${a.durasi} s | \`${a.id}\`<br>${a.adegan} | ${n.suara} | ${n.teks} | ${layar(a)} |`;
      t += a.durasi;
      return b;
    });
    return `## ${judul} (${menit(t)})\n\n| Mulai | Lama | Adegan | Suara | Narasi (English) | Teks layar |\n|---|---|---|---|---|---|\n${baris.join('\n')}\n`;
  });
  const isi = `# Naskah video anak (versi 3, bahasa Inggris)

Berkas ini dibuat dari \`tools/video/naskah-anak.mjs\` dan \`tools/video/narasi-anak.json\`
(\`node --experimental-websocket tools/video/buat-anak.mjs --naskah\`). Ubah di sana, bukan di sini.

Format: tegak 1080x1920, 30 fps, H.264 + AAC. Zona aman: tanpa isi penting di 320 px bawah, 140 px kanan,
dan 180 px atas. Layar aplikasi adalah rekaman asli (berbahasa Indonesia) dengan label Inggris pada tombol yang disorot.
Musik dan efek dibuat sendiri dengan kode; musik mengecil saat ada narasi.

## Memasang suara narasi

Suara narasi belum dibuat. Daftar barisnya ada di \`tools/video/narasi-anak.json\` (id adegan, teks, suara
perempuan atau laki; "laki" adalah suara Momo). Simpan satu berkas per adegan sebagai
\`tools/video/suara/<id>.wav\` (WAV PCM atau float, laju berapa pun), lalu jalankan:

\`\`\`
node --experimental-websocket tools/video/buat-anak.mjs
\`\`\`

Lama adegan mengikuti panjang suara. Tanpa berkas suara, dipakai lama di tabel.

${bagian.join('\n')}`;
  const tujuan = path.join(PROYEK, 'docs/08-naskah-anak-inggris.md');
  fs.writeFileSync(tujuan, isi);
  console.log(`naskah: ${tujuan}`);
}

const pilihan = process.argv.slice(2);
if (pilihan.includes('--naskah')) { tulisNaskah(); process.exit(0); }
const minta = pilihan.filter((a) => !a.startsWith('--'));
const nama = minta.length ? minta : Object.keys(VIDEO);
if (nama.some((n) => !VIDEO[n])) throw new Error('Nama video: promosi atau tutorial.');

const klip = {};
for (const [berkas, rekam] of Object.entries(REKAMAN)) {
  const jalur = path.join(folder, berkas);
  if (pilihan.includes('--rekam') || !fs.existsSync(jalur)) await rekam(folder);
  Object.assign(klip, JSON.parse(fs.readFileSync(jalur, 'utf8')));
}
const detik = pilihan.find((a) => a.startsWith('--cuplik='))?.slice('--cuplik='.length).split(',').map(Number);
let bersih = true;
for (const n of nama) {
  const { naskah, rentang } = VIDEO[n];
  const suara = muatSuara(folderSuara, naskah.map((a) => a.id));
  const garis = garisWaktu(naskah, klip, suara);
  if (garis.durasi < rentang[0] || garis.durasi > rentang[1]) console.log(`PERHATIAN ${n}: ${garis.durasi.toFixed(1)} detik, di luar ${rentang.join('-')} detik`);
  const temuan = detik
    ? await cuplik(garis, detik, klip, folder, path.join(folder, `cuplik-${n}`))
    : await susunAnak(n, garis, klip, folder, path.join(folderHasil, `cilukata-kids-${n === 'promosi' ? 'promo' : n}.mp4`));
  console.log(temuan.length ? `PERIKSA ${n}:\n  ${temuan.join('\n  ')}` : `zona aman ${n}: tidak ada temuan`);
  bersih &&= !temuan.length;
  console.log(`adegan ${n} (mulai): ${garis.adegan.map((a) => `${a.id}@${a.mulai.toFixed(1)}`).join(' ')}`);
}
process.exit(bersih ? 0 : 2);
