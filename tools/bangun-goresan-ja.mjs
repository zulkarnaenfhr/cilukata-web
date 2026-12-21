// Membangun `public/data/goresan_ja.json`: titik median tiap goresan untuk kana (hiragana dan katakana) dan kanji yang
// dipakai pelajaran Jepang (`course_ja*.json`). Sumbernya berkas SVG KanjiVG (Ulrich Apel, lisensi CC BY-SA 3.0,
// lihat public/licenses/LISENSI-KANJIVG.txt). Berkas SVG itu TIDAK disimpan di repo; folder-nya diberikan lewat baris perintah.
//
// Garis tengah KanjiVG (kotak 109 x 109, y ke bawah) diubah ke kotak 1024 x 1024 dengan y ke bawah, sama dengan
// `DataGoresan.medians` yang dipakai `stroke-matcher.service.ts`. Tiap goresan disimpan sebagai titik berjarak tetap
// (`LANGKAH`) dalam satu larik datar [x0, y0, x1, y1, ...] supaya berkasnya kecil. Bentuk goresan (outline) dibuat
// saat aplikasi berjalan dari garis tengah itu, jadi tidak disimpan di sini.
//
// Pemakaian:  node tools/bangun-goresan-ja.mjs <folder kanji KanjiVG>       bangun, periksa, lalu tulis
//             node tools/bangun-goresan-ja.mjs --periksa                    hanya periksa berkas yang ada (tanpa SVG)
//             node tools/bangun-goresan-ja.mjs --periksa <folder kanji>    periksa juga jumlah goresan tiap aksara
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const folderProyek = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const FOLDER_DATA = path.join(folderProyek, 'public', 'data');
const BERKAS_HASIL = path.join(FOLDER_DATA, 'goresan_ja.json');

/** Versi bentuk berkas (kolom dan urutannya). */
export const FORMAT_GORESAN_JA = 1;
/** Batas ukuran berkas (byte). Di atas ini harus dipecah per aksara. */
export const MAKS_UKURAN_GORESAN_JA = 3_000_000;
/** Sisi kotak KanjiVG dan kotak tujuan (sama dengan `SISI_GORESAN` di aplikasi). */
export const SISI_KANJIVG = 109;
export const SISI_TUJUAN = 1024;
/** Jarak antar titik median (satuan kotak 1024). */
export const LANGKAH = 32;
/** Jumlah titik sampel tiap kurva Bezier sebelum diambil ulang dengan jarak tetap. */
const SAMPEL_KURVA = 16;

/** Kode aksara menurut nama berkas KanjiVG (mis. 日 menjadi 065e5.svg). */
export const namaBerkas = (ch) => `${ch.codePointAt(0).toString(16).padStart(5, '0')}.svg`;

/** True bila aksara termasuk kana (hiragana atau katakana) atau kanji yang dipakai pelajaran Jepang. */
export function adaAksaraJepang(ch) {
  const k = ch.codePointAt(0);
  return (k >= 0x3041 && k <= 0x3096) || (k >= 0x30a1 && k <= 0x30fa) || (k >= 0x4e00 && k <= 0x9fff) || (k >= 0x3400 && k <= 0x4dbf);
}

/** Semua kana dan kanji yang muncul di materi Jepang (`course_ja*.json`), urut menurut kemunculan pertama. */
export function aksaraPelajaranJepang(folderData) {
  const berkas = fs.readdirSync(folderData).filter((n) => /^course_ja\w*\.json$/.test(n)).sort();
  const hasil = new Set();
  for (const n of berkas) for (const ch of fs.readFileSync(path.join(folderData, n), 'utf8')) if (adaAksaraJepang(ch)) hasil.add(ch);
  return [...hasil];
}

/** Jumlah elemen `<path>` dalam SVG (tiap goresan KanjiVG adalah satu elemen `path`). */
export function hitungPathSvg(svg) {
  return (svg.match(/<path\b/g) ?? []).length;
}

/** Atribut `d` tiap elemen `<path>` berurutan, yaitu bentuk garis tengah tiap goresan. */
export function ambilPathSvg(svg) {
  return [...svg.matchAll(/<path\b[^>]*?\sd="([^"]*)"/g)].map((m) => m[1]);
}

/** Token perintah dan angka dalam atribut `d`. KanjiVG memakai nilai seperti `1.5.5` dan `0-0.16`. */
const RE_TOKEN = /[MmLlHhVvCcSsQqTtAaZz]|[-+]?(?:\d+\.?\d*|\.\d+)(?:[eE][-+]?\d+)?/g;

/** Titik sepanjang satu path SVG (kotak asli KanjiVG), perintah M, L, H, V, C, S, Q, T, dan Z; relatif dan mutlak. */
export function titikPath(d) {
  const t = d.match(RE_TOKEN) ?? [];
  const hasil = [];
  let i = 0;
  let cmd = '';
  let x = 0;
  let y = 0;
  let mx = 0;
  let my = 0;
  /** Titik kontrol terakhir (untuk S dan T yang menyambung kurva sebelumnya). */
  let kontrol = null;
  let kontrolJenis = '';
  const angka = () => {
    const v = Number(t[i++]);
    if (!Number.isFinite(v)) throw new Error(`angka tidak valid dalam path: ${d.slice(0, 60)}`);
    return v;
  };
  const sampel = (p0, p1, p2, p3) => {
    for (let k = 1; k <= SAMPEL_KURVA; k++) {
      const u = k / SAMPEL_KURVA;
      const a = (1 - u) ** 3;
      const b = 3 * (1 - u) ** 2 * u;
      const c = 3 * (1 - u) * u ** 2;
      const e = u ** 3;
      hasil.push({ x: a * p0.x + b * p1.x + c * p2.x + e * p3.x, y: a * p0.y + b * p1.y + c * p2.y + e * p3.y });
    }
  };
  const sampelQ = (p0, p1, p2) => {
    for (let k = 1; k <= SAMPEL_KURVA; k++) {
      const u = k / SAMPEL_KURVA;
      hasil.push({ x: (1 - u) ** 2 * p0.x + 2 * (1 - u) * u * p1.x + u ** 2 * p2.x, y: (1 - u) ** 2 * p0.y + 2 * (1 - u) * u * p1.y + u ** 2 * p2.y });
    }
  };
  while (i < t.length) {
    if (/^[A-Za-z]$/.test(t[i])) cmd = t[i++];
    else if (!cmd) throw new Error(`path tanpa perintah: ${d.slice(0, 60)}`);
    const rel = cmd === cmd.toLowerCase();
    const huruf = cmd.toUpperCase();
    const dx = rel ? x : 0;
    const dy = rel ? y : 0;
    if (huruf === 'Z') {
      x = mx;
      y = my;
      hasil.push({ x, y });
      kontrol = null;
      cmd = '';
      continue;
    }
    if (huruf === 'M') {
      x = dx + angka();
      y = dy + angka();
      mx = x;
      my = y;
      hasil.push({ x, y });
      cmd = rel ? 'l' : 'L';
      kontrol = null;
    } else if (huruf === 'L') {
      x = dx + angka();
      y = dy + angka();
      hasil.push({ x, y });
      kontrol = null;
    } else if (huruf === 'H') {
      x = (rel ? x : 0) + angka();
      hasil.push({ x, y });
      kontrol = null;
    } else if (huruf === 'V') {
      y = (rel ? y : 0) + angka();
      hasil.push({ x, y });
      kontrol = null;
    } else if (huruf === 'C' || huruf === 'S') {
      const p0 = { x, y };
      let p1;
      if (huruf === 'C') p1 = { x: dx + angka(), y: dy + angka() };
      else p1 = kontrolJenis === 'C' && kontrol ? { x: 2 * x - kontrol.x, y: 2 * y - kontrol.y } : { x, y };
      const p2 = { x: dx + angka(), y: dy + angka() };
      const p3 = { x: dx + angka(), y: dy + angka() };
      sampel(p0, p1, p2, p3);
      kontrol = p2;
      kontrolJenis = 'C';
      x = p3.x;
      y = p3.y;
    } else if (huruf === 'Q' || huruf === 'T') {
      const p0 = { x, y };
      let p1;
      if (huruf === 'Q') p1 = { x: dx + angka(), y: dy + angka() };
      else p1 = kontrolJenis === 'Q' && kontrol ? { x: 2 * x - kontrol.x, y: 2 * y - kontrol.y } : { x, y };
      const p2 = { x: dx + angka(), y: dy + angka() };
      sampelQ(p0, p1, p2);
      kontrol = p1;
      kontrolJenis = 'Q';
      x = p2.x;
      y = p2.y;
    } else {
      throw new Error(`perintah ${cmd} belum didukung (path KanjiVG hanya memakai M, L, H, V, C, S, Q, T, Z)`);
    }
    if (huruf !== 'C' && huruf !== 'S' && huruf !== 'Q' && huruf !== 'T') kontrolJenis = '';
  }
  return hasil;
}

/** Mengambil titik dengan jarak sama rata sepanjang garis, `n` titik (ujung pertama dan terakhir ikut). */
export function ambilUlangTitik(p, n) {
  const jarak = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const pertama = p[0];
  const seg = [];
  let total = 0;
  for (let i = 1; i < p.length; i++) {
    const d = jarak(p[i - 1], p[i]);
    seg.push(d);
    total += d;
  }
  const hasil = [{ x: pertama.x, y: pertama.y }];
  let i = 1;
  let sampai = 0;
  for (let k = 1; k < n - 1; k++) {
    const target = (total * k) / (n - 1);
    while (i < p.length - 1 && sampai + seg[i - 1] < target) { sampai += seg[i - 1]; i++; }
    const d = seg[i - 1] ?? 0;
    const f = d > 0 ? (target - sampai) / d : 0;
    hasil.push({ x: p[i - 1].x + (p[i].x - p[i - 1].x) * f, y: p[i - 1].y + (p[i].y - p[i - 1].y) * f });
  }
  const ujung = p[p.length - 1];
  hasil.push({ x: ujung.x, y: ujung.y });
  return hasil;
}

/** Garis tengah satu goresan dalam kotak 1024 (y ke bawah), berjarak `LANGKAH`, sebagai larik datar terbulat. */
export function medianGoresan(d) {
  const skala = SISI_TUJUAN / SISI_KANJIVG;
  const titik = titikPath(d).map((t) => ({ x: t.x * skala, y: t.y * skala }));
  if (titik.length < 2) throw new Error(`goresan tanpa garis: ${d.slice(0, 60)}`);
  let total = 0;
  for (let i = 1; i < titik.length; i++) total += Math.hypot(titik[i].x - titik[i - 1].x, titik[i].y - titik[i - 1].y);
  const n = Math.max(2, Math.ceil(total / LANGKAH) + 1);
  return ambilUlangTitik(titik, n).flatMap((t) => [Math.round(t.x), Math.round(t.y)]);
}

/** Semua goresan satu aksara dari isi berkas SVG-nya. */
export function goresanDariSvg(svg) {
  return ambilPathSvg(svg).map(medianGoresan);
}

/**
 * Membangun isi berkas dari folder SVG. `aksara` menentukan urutan dan isinya; aksara yang berkasnya tidak ada
 * dilaporkan lewat `galat`, jadi tidak ada yang diam-diam hilang.
 */
export function bangunGoresanJa(folderSvg, aksara) {
  const huruf = {};
  const galat = [];
  for (const ch of aksara) {
    const berkas = path.join(folderSvg, namaBerkas(ch));
    if (!fs.existsSync(berkas)) { galat.push(`${ch}: berkas SVG ${namaBerkas(ch)} tidak ada`); continue; }
    huruf[ch] = goresanDariSvg(fs.readFileSync(berkas, 'utf8'));
  }
  return { data: { format: FORMAT_GORESAN_JA, satuan: `kotak ${SISI_TUJUAN}, y ke bawah, langkah ${LANGKAH}`, huruf }, galat };
}

/** Memeriksa isi berkas: bentuk, cakupan aksara pelajaran, ukuran, dan (bila folder SVG diberikan) jumlah goresan. */
export function periksaGoresanJa(data, { aksara, ukuranByte, folderSvg } = {}) {
  const galat = [];
  if (!data || data.format !== FORMAT_GORESAN_JA || !data.huruf || typeof data.huruf !== 'object') {
    return ['bentuk berkas goresan tidak valid (format atau huruf)'];
  }
  for (const [ch, goresan] of Object.entries(data.huruf)) {
    if (!Array.isArray(goresan) || goresan.length === 0) { galat.push(`${ch}: tanpa goresan`); continue; }
    goresan.forEach((g, i) => {
      if (!Array.isArray(g) || g.length < 4 || g.length % 2 !== 0) { galat.push(`${ch} goresan ${i + 1}: harus berisi minimal dua titik`); return; }
      if (g.some((v) => !Number.isInteger(v) || v < -200 || v > 1200)) galat.push(`${ch} goresan ${i + 1}: koordinat di luar kotak`);
    });
  }
  if (aksara) {
    for (const ch of aksara) if (!data.huruf[ch]) galat.push(`${ch}: dipakai pelajaran tetapi tidak punya data goresan`);
  }
  if (ukuranByte !== undefined && ukuranByte > MAKS_UKURAN_GORESAN_JA) {
    galat.push(`ukuran ${ukuranByte} byte melewati batas ${MAKS_UKURAN_GORESAN_JA} byte`);
  }
  if (folderSvg) {
    for (const [ch, goresan] of Object.entries(data.huruf)) {
      const berkas = path.join(folderSvg, namaBerkas(ch));
      if (!fs.existsSync(berkas)) { galat.push(`${ch}: berkas SVG ${namaBerkas(ch)} tidak ada`); continue; }
      const jumlah = hitungPathSvg(fs.readFileSync(berkas, 'utf8'));
      if (jumlah !== goresan.length) galat.push(`${ch}: ${goresan.length} goresan, SVG punya ${jumlah} path`);
    }
  }
  return galat;
}

/** Jalankan dari baris perintah: bangun dari folder SVG, atau (`--periksa`) hanya periksa berkas yang ada. */
function jalankan(args) {
  const aksara = aksaraPelajaranJepang(FOLDER_DATA);
  if (args[0] === '--periksa') {
    const folderSvg = args[1];
    const teks = fs.readFileSync(BERKAS_HASIL, 'utf8');
    const galat = periksaGoresanJa(JSON.parse(teks), { aksara, ukuranByte: Buffer.byteLength(teks), folderSvg });
    if (galat.length) { console.error(galat.join('\n')); process.exit(1); }
    console.log(`goresan_ja.json lolos periksa: ${Object.keys(JSON.parse(teks).huruf).length} aksara, ${Buffer.byteLength(teks)} byte${folderSvg ? ', jumlah goresan cocok dengan SVG' : ''}`);
    return;
  }
  if (!args[0]) {
    console.error('Pakai: node tools/bangun-goresan-ja.mjs <folder kanji KanjiVG>   atau   node tools/bangun-goresan-ja.mjs --periksa');
    process.exit(1);
  }
  const { data, galat: galatBangun } = bangunGoresanJa(args[0], aksara);
  const teks = JSON.stringify(data);
  const galat = [...galatBangun, ...periksaGoresanJa(data, { aksara, ukuranByte: Buffer.byteLength(teks), folderSvg: args[0] })];
  if (galat.length) { console.error(galat.join('\n')); process.exit(1); }
  fs.writeFileSync(BERKAS_HASIL, teks);
  console.log(`goresan_ja.json ditulis: ${aksara.length} aksara, ${Buffer.byteLength(teks)} byte`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) jalankan(process.argv.slice(2));
