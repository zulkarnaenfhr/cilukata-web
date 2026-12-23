// Konten Instagram versi 6 (gaya sama dengan video "cerita"): carousel 4:5, tiga post feed 4:5, dan tiga Story 9:16 (bagian bawah
// Story dibiarkan kosong untuk stiker Instagram: polling, kuis, atau link).
// Layar aplikasi dan pandanya diambil dari rekaman buat-cerita (klip-cerita.json).
//
// Pemakaian:  VIDEO_TMP=<folder rekaman> node --experimental-websocket tools/video/buat-ig-v6.mjs
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { bukaChrome, tidur } from './chrome.mjs';
import { fotoPada } from './susun.mjs';

const SINI = path.dirname(fileURLToPath(import.meta.url));
const folder = path.resolve(process.env.VIDEO_TMP ?? path.join(os.tmpdir(), 'cilukata-video-cerita'));
const keluar = path.resolve(process.env.VIDEO_KELUAR ?? path.join(SINI, '../../promosi/versi-6/instagram'));
const klip = JSON.parse(fs.readFileSync(path.join(folder, 'klip-cerita.json'), 'utf8'));
const foto = (k, tanda, geser = 0) => fotoPada(klip[k], (tanda === 'mulai' ? 0 : klip[k].tanda[tanda]) + geser, folder);
const P = klip.suara.panggung;

const LAYAR = {
  peta: fotoPada(klip.peta, klip.peta.durasi - 0.1, folder),
  soal: foto('soal', 'jawab', 4.2),
  stiker: foto('soal', 'hasil', 2.9),
  nulis: foto('nulis', 'selesai', 1),
  panggil: foto('suara', 'terkirim1', 1.2),
};
const PANDA = { biasa: foto('suara', 'sambung', 1), senang: foto('suara', 'terkirim1', 1.2) };

const panda = (src, lebar) => `<div class="panda" style="width:${lebar}px;height:${Math.round(P.h * lebar / 390)}px"><img src="${src}" style="width:${lebar}px;top:${-P.y * lebar / 390 - 10}px"></div>`;
const judul = (satu, dua, sub = '') => `<div class="judul"><div class="satu">${satu}</div><div class="dua">${dua}</div>${sub ? `<div class="sub">${sub}</div>` : ''}</div>`;
const hp = (src) => `<div class="hp"><img src="${src}"></div>`;
const gelembung = (hz, py, kelas = '') => `<div class="gelembung ${kelas}"><div class="hz">${hz}</div><div class="py">${py}</div></div>`;
const ajakan = () => `<div class="nama">Cilukata</div><p>Belajar Mandarin<br>untuk semua umur</p><div class="tombol">Gratis, tanpa iklan</div><div class="alamat">cilukata-web.vercel.app</div>`;

/** Tiap halaman: nama berkas, warna latar, isi, dan bentuk (`story` = 1080x1920, lainnya 1080x1350). */
const HALAMAN = [
  ['carousel-1', 'malam', `${judul('Panda ini', 'nyapa kamu.', 'Bisa balas nggak? Geser &rarr;')}<div class="tengah">${panda(PANDA.biasa, 940)}${gelembung('你好！', 'Nǐ hǎo!')}</div>`],
  ['carousel-2', 'bambu', `${judul('Tenang.', 'Latihan dulu!', 'Ikuti jalan setapaknya')}${hp(LAYAR.peta)}`],
  ['carousel-3', 'krem', `${judul('Dengar, pilih,', 'langsung tahu.', 'Jawaban dijelaskan saat itu juga')}${hp(LAYAR.soal)}`],
  ['carousel-4', 'ungu', `${judul('Selesai?', 'Dapat stiker!', 'Ada 12 jenis untuk dikumpulkan')}${hp(LAYAR.stiker)}`],
  ['carousel-5', 'krem', `${judul('Nulis Hanzi', 'pakai jari.', 'Urutan goresannya ditunjukin')}${hp(LAYAR.nulis)}`],
  ['carousel-6', 'bambu', `${judul('Video Call,', 'jawab pakai suara.', 'Di mode dengan mikrofon')}${hp(LAYAR.panggil)}`],
  ['carousel-7', 'ungu', `<div class="akhir">${panda(PANDA.senang, 640)}${ajakan()}</div>`],
  ['feed-1-tebak', 'malam', `${judul('Coba tebak,', 'apa artinya?')}<div class="kartu"><div class="raksasa">你好</div><div class="py">nǐ hǎo</div></div>
    <div class="pilihan"><div>A. Selamat tinggal</div><div>B. Halo</div><div>C. Terima kasih</div></div><div class="catatan">Jawab di komentar</div>`],
  ['feed-2-huruf', 'krem', `${judul('Satu huruf,', 'dua bagian.')}<div class="rumus"><div class="kotak"><b>女</b><span>perempuan</span></div><i>+</i><div class="kotak"><b>子</b><span>anak</span></div></div>
    <div class="panah">&darr;</div><div class="kartu"><div class="raksasa">好</div><div class="py">hǎo</div><div class="arti">baik</div></div>`],
  ['feed-3-sapaan', 'bambu', `${judul('Simpan dulu,', '3 kata pertama.')}<div class="daftar">
    <div><b>你好</b><span><i>nǐ hǎo</i>halo</span></div><div><b>谢谢</b><span><i>xièxie</i>terima kasih</span></div><div><b>再见</b><span><i>zàijiàn</i>sampai jumpa</span></div></div>
    <div class="catatan">Latihan pengucapannya di Cilukata</div>`],
  ['story-1-polling', 'malam', `${judul('Bisa baca', 'ini?')}<div class="kartu"><div class="raksasa">你好</div></div>`, 'story'],
  ['story-2-kuis', 'krem', `${judul('Kuis cepat:', '谢谢 artinya?')}<div class="kartu"><div class="raksasa">谢谢</div><div class="py">xièxie</div></div>`, 'story'],
  ['story-3-link', 'ungu', `<div class="akhir">${panda(PANDA.senang, 640)}${ajakan()}</div>`, 'story'],
];

const CSS = `
  :root { --teks: #2A1E5C; --ungu: #6B3FE0; --kuning: #FFB81C; --bingkai: #241C48; }
  * { margin: 0; padding: 0; box-sizing: border-box; }
  body { width: 1080px; overflow: hidden; color: var(--teks); font-family: ui-rounded, "SF Pro Rounded", "Nunito", system-ui, sans-serif;
    display: flex; flex-direction: column; align-items: center; position: relative; }
  body.malam { background: linear-gradient(#1B1440, #3A2B80); }
  body.bambu { background: linear-gradient(#E3F4DB, #BFE6AE); }
  body.krem { background: linear-gradient(#FFF9F0, #FFEFD2); }
  body.ungu { background: linear-gradient(#7C52EC, #5B31C9); }
  .judul { margin-top: 70px; display: flex; flex-direction: column; align-items: center; gap: 14px; text-align: center; }
  .satu, .dua { font-size: 74px; font-weight: 900; line-height: 1.12; white-space: nowrap; }
  .dua { background: var(--kuning); border-radius: 26px; padding: 4px 30px 10px; box-shadow: 0 9px 0 rgba(0,0,0,.22); }
  .sub { font-size: 36px; font-weight: 700; margin-top: 8px; }
  .malam .satu, .ungu .satu, .malam .sub, .ungu .sub, .malam .catatan { color: #fff; }
  .hp { position: absolute; left: 290px; top: 372px; width: 500px; height: 960px; border-radius: 56px; background: var(--bingkai); padding: 12px; box-shadow: 0 22px 40px rgba(20,10,60,.3); }
  .hp img { width: 476px; height: 928px; border-radius: 44px; display: block; }
  .tengah { display: flex; flex-direction: column; align-items: flex-start; gap: 34px; margin-top: 50px; width: 940px; }
  .panda { position: relative; overflow: hidden; border-radius: 52px; border: 10px solid #fff; box-shadow: 0 16px 0 rgba(0,0,0,.22); flex: none; }
  .panda img { position: absolute; left: -10px; }
  .gelembung { background: #fff; border-radius: 46px; border-top-left-radius: 8px; padding: 22px 44px 28px; box-shadow: 0 12px 0 rgba(0,0,0,.2); }
  .hz, .raksasa, .rumus b, .daftar b { font-family: "PingFang SC", sans-serif; font-weight: 700; }
  .hz { font-size: 90px; line-height: 1.15; }
  .py { font-size: 46px; font-weight: 800; color: var(--ungu); }
  .akhir { display: flex; flex-direction: column; align-items: center; gap: 36px; text-align: center; color: #fff; margin-top: 110px; }
  .akhir .nama { font-size: 150px; font-weight: 900; line-height: 1; }
  .akhir p { font-size: 54px; font-weight: 800; line-height: 1.25; }
  .akhir .tombol { background: var(--kuning); color: var(--teks); font-size: 52px; font-weight: 900; border-radius: 80px; padding: 26px 54px; box-shadow: 0 12px 0 rgba(0,0,0,.25); }
  .akhir .alamat { font-size: 42px; font-weight: 800; background: rgba(255,255,255,.16); border-radius: 30px; padding: 16px 30px; }
  .kartu { margin-top: 48px; background: #fff; border-radius: 56px; width: 640px; padding: 26px 20px 40px; text-align: center; box-shadow: 0 14px 0 rgba(0,0,0,.2); }
  .raksasa { font-size: 230px; line-height: 1.2; }
  .kartu .arti { font-size: 50px; font-weight: 800; }
  .pilihan { margin-top: 56px; display: flex; flex-direction: column; gap: 24px; width: 760px; }
  .pilihan div { background: #fff; border-radius: 40px; padding: 22px 44px; font-size: 46px; font-weight: 800; box-shadow: 0 8px 0 rgba(0,0,0,.2); }
  .catatan { margin-top: 36px; font-size: 40px; font-weight: 800; }
  .rumus { margin-top: 44px; display: flex; align-items: center; gap: 36px; }
  .rumus i { font-style: normal; font-size: 80px; font-weight: 900; }
  .kotak { background: #fff; border-radius: 40px; width: 270px; padding: 10px 0 22px; text-align: center; box-shadow: 0 10px 0 rgba(0,0,0,.16); }
  .rumus b { display: block; font-size: 130px; line-height: 1.25; }
  .kotak span { font-size: 36px; font-weight: 800; }
  .panah { font-size: 70px; font-weight: 900; margin-top: 14px; }
  .panah + .kartu { margin-top: 10px; width: 460px; padding-bottom: 24px; }
  .panah + .kartu .raksasa { font-size: 170px; }
  .daftar { margin-top: 60px; display: flex; flex-direction: column; gap: 34px; width: 900px; }
  .daftar div { background: #fff; border-radius: 48px; padding: 30px 48px; display: flex; align-items: center; justify-content: space-between; box-shadow: 0 10px 0 rgba(0,0,0,.16); }
  .daftar b { font-size: 120px; line-height: 1.2; }
  .daftar span { display: flex; flex-direction: column; align-items: flex-end; font-size: 44px; font-weight: 800; }
  .daftar i { font-style: normal; color: var(--ungu); font-size: 48px; }
  .story .judul { margin-top: 250px; }
  .story .kartu { margin-top: 80px; }
  .story .akhir { margin-top: 200px; }
`;

fs.mkdirSync(keluar, { recursive: true });
const chrome = await bukaChrome({ lebar: 1080, tinggi: 1350, skala: 1 });
const temuan = [];
try {
  for (const [nama, latar, isi, bentuk] of HALAMAN) {
    const tinggi = bentuk === 'story' ? 1920 : 1350;
    await chrome.kirim('Emulation.setDeviceMetricsOverride', { width: 1080, height: tinggi, deviceScaleFactor: 1, mobile: false });
    const html = path.join(folder, `ig-${nama}.html`);
    fs.writeFileSync(html, `<!doctype html><meta charset="utf-8"><style>${CSS} html,body{height:${tinggi}px}</style><body class="${latar} ${bentuk ?? ''}">${isi}</body>`);
    await chrome.kirim('Page.navigate', { url: pathToFileURL(html).href });
    await tidur(700);
    await chrome.jalankan(`Promise.all([...document.images].map((i) => i.decode()))`);
    temuan.push(...(await chrome.jalankan(`[...document.querySelectorAll('.judul > *, .kartu, .pilihan, .daftar, .gelembung, .akhir > :not(.panda), .catatan, .rumus')]
      .filter((e) => { const r = e.getBoundingClientRect(); return r.left < 20 || r.right > 1060 || r.bottom > ${tinggi - 30} || e.scrollWidth > e.clientWidth + 2; })
      .map((e) => e.textContent.trim().slice(0, 30))`)).map((t) => `${nama}: ${t}`));
    const { data } = await chrome.kirim('Page.captureScreenshot', { format: 'png' });
    fs.writeFileSync(path.join(keluar, `${nama}.png`), Buffer.from(data, 'base64'));
  }
} finally {
  await chrome.tutup();
}
console.log(`${HALAMAN.length} gambar di ${keluar}`);
console.log(temuan.length ? `PERIKSA:\n  ${temuan.join('\n  ')}` : 'tata letak: tidak ada temuan');
process.exit(temuan.length ? 2 : 0);
