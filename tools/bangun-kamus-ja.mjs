// Membangun kamus Jepang `public/data/kamus_ja.json` dari materi Jepang (`course_ja*.json`) dan JMdict (arti Inggris).
// Keputusan lengkapnya ada di docs/06-jepang.md (bagian Kamus).
//
// Isi: semua kata dari pelajaran (arti Indonesia dari pelajaran) dan entri JMdict yang bertanda umum (common).
// Kata pelajaran yang juga ada di JMdict tidak diulang; arti Inggrisnya dipakai di baris pelajaran.
// Tiap baris: [tulisan, kana, romaji, kanji, arti Indonesia, arti Inggris, anak]. `anak` = 0 bila kata itu
// disembunyikan di Mode Anak (JMdict menandainya kasar, vulgar, merendahkan, atau sensitif). Kata yang memuat
// pemicu daftar saring disaring saat aplikasi berjalan (`src/service/kamus-jepang.service.ts`), bukan di sini.
//
// Pemakaian:  node tools/bangun-kamus-ja.mjs <jalur jmdict-eng-3.6.2.json>   bangun, periksa, lalu tulis
//             node tools/bangun-kamus-ja.mjs --periksa                       hanya memeriksa berkas yang ada
// JMdict tidak disimpan di repo (diunduh terpisah; lisensi CC BY-SA 4.0, lihat public/licenses/).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { keRomaji } from '../src/base/helper/util/kana.util.mjs';

const folderProyek = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const FOLDER_DATA = path.join(folderProyek, 'public', 'data');
const BERKAS_HASIL = path.join(FOLDER_DATA, 'kamus_ja.json');

/** Versi bentuk berkas (kolom dan urutannya). */
export const FORMAT_KAMUS_JA = 1;
/** Batas ukuran berkas (byte). Di atas ini unduhan tab Kamus Jepang terlalu berat. */
export const MAKS_UKURAN_KAMUS_JA = 3_000_000;
/** Panjang paling banyak arti Inggris per kata (karakter). */
export const MAKS_ARTI_EN = 120;
/**
 * Penanda misc JMdict untuk makna yang tidak dimuat di kamus anak: vulgar, kasar (X), merendahkan, sensitif, dan slang.
 * Makna seperti itu dibuang dari arti Inggris; kata yang semua maknanya begitu ditandai tidak boleh di Mode Anak.
 */
const MISC_DEWASA = ['vulg', 'X', 'derog', 'sens', 'sl'];

/** Hiragana, katakana, dan tanda panjang ー. */
const KANA_RE = /^[\u3041-\u3096\u30a1-\u30fa\u30fc]+$/;
/** Romaji: huruf Latin kecil, apostrof (n'a), dan spasi. */
const ROMAJI_RE = /^[a-z'][a-z' ]*$/;
const KANJI = /\p{Script=Han}/u;

/** Kanji yang dipakai dalam sebuah tulisan, sekali tiap aksara, menurut urutan kemunculan. */
export function kanjiDari(teks) {
  return [...new Set([...teks].filter((c) => KANJI.test(c)))].join('');
}

/** Kunci untuk menggabungkan kata yang sama (tulisan dan bacaan). */
export function kunciKata(tulisan, kana) {
  return `${tulisan}|${kana}`;
}

/** Berkas kursus Jepang: `course_ja.json` beserta tingkat lanjutannya, dalam urutan tingkat. */
export function bacaKursusJa(folder = FOLDER_DATA) {
  const awal = JSON.parse(fs.readFileSync(path.join(folder, 'course_ja.json'), 'utf8'));
  const lanjutan = (awal.lanjutan ?? []).map((l) => JSON.parse(fs.readFileSync(path.join(folder, l.berkas), 'utf8')));
  return [awal, ...lanjutan];
}

/** Satu contoh "Kata baru" menjadi tulisan, bacaan kana, romaji, dan arti. Kolom `py` berbentuk "kana · romaji". */
function bacaPelajaran(contoh) {
  const py = (contoh.py ?? '').trim();
  const bagian = py.split(' · ');
  let kana;
  let romaji;
  if (bagian.length === 2) {
    // Frasa dengan beberapa kata memakai spasi di bacaannya (また あした): spasi dibuang dari kana, tidak dari romaji.
    kana = bagian[0].replace(/\s+/g, '');
    romaji = bagian[1].trim();
  } else if (bagian.length === 1 && KANA_RE.test(contoh.hz)) {
    // Kata yang sudah kana seluruhnya: tulisannya adalah bacaannya, kolom py berisi romaji.
    kana = contoh.hz;
    romaji = py;
  } else {
    throw new Error(`Kata "${contoh.hz}" tidak punya bacaan kana (kolom py: "${py}")`);
  }
  if (!KANA_RE.test(kana)) throw new Error(`Bacaan kana "${kana}" untuk "${contoh.hz}" bukan kana`);
  return { tulisan: contoh.hz, kana, romaji, idn: contoh.id ?? '' };
}

/** Semua kata dari contoh "Kata baru" di semua pelajaran, menurut urutan materi (belum digabung). */
export function kataPelajaran(kursus) {
  const hasil = [];
  for (const c of kursus) {
    for (const s of c.sections) {
      for (const u of s.units) {
        for (const l of u.lessons) {
          for (const x of l.exercises) {
            if (x.type !== 'info' || x.title !== 'Kata baru') continue;
            for (const contoh of x.examples ?? []) hasil.push(bacaPelajaran(contoh));
          }
        }
      }
    }
  }
  return hasil;
}

/** Arti Inggris sebuah entri JMdict: sampai tiga makna, tiap makna sampai tiga padanan, dipotong bila panjang. */
function artiInggris(sense) {
  const bagian = sense.slice(0, 3)
    .map((s) => (s.gloss ?? []).filter((g) => g.lang === 'eng').slice(0, 3).map((g) => g.text).join(', '))
    .filter((t) => t !== '');
  const teks = [...new Set(bagian)].join('; ');
  if (teks.length <= MAKS_ARTI_EN) return teks;
  return `${teks.slice(0, MAKS_ARTI_EN - 3).replace(/[,; ]+[^,; ]*$/, '')}...`;
}

/**
 * Satu entri JMdict menjadi baris, bila bertanda umum (common) dan bacaannya kana biasa; selain itu null.
 * Bentuk utama: kanji umum pertama (atau kana umum bila tanpa kanji), dengan bacaan yang berlaku untuknya.
 */
function bacaJmdict(w) {
  const kanji = w.kanji ?? [];
  const kana = w.kana ?? [];
  const umum = kanji.some((k) => k.common) || kana.some((k) => k.common);
  if (!umum || kana.length === 0) return null;
  let tulisan;
  let bacaan;
  if (kanji.length > 0) {
    const bentuk = kanji.find((k) => k.common) ?? kanji[0];
    tulisan = bentuk.text;
    const berlaku = kana.filter((k) => k.appliesToKanji.includes('*') || k.appliesToKanji.includes(bentuk.text));
    bacaan = berlaku.find((k) => k.common) ?? berlaku[0] ?? kana.find((k) => k.common) ?? kana[0];
  } else {
    bacaan = kana.find((k) => k.common) ?? kana[0];
    tulisan = bacaan.text;
  }
  const kanaTeks = bacaan.text;
  const romaji = keRomaji(kanaTeks);
  if (!KANA_RE.test(kanaTeks) || !ROMAJI_RE.test(romaji)) return null;
  const aman = w.sense.filter((s) => !(s.misc ?? []).some((m) => MISC_DEWASA.includes(m)));
  // Semua makna kasar: arti tetap dimuat (untuk Mode Dewasa) tetapi kata disembunyikan di Mode Anak.
  const en = artiInggris(aman.length > 0 ? aman : w.sense);
  return { tulisan, kana: kanaTeks, romaji, kanji: kanjiDari(tulisan), en, anak: aman.length > 0 ? 1 : 0 };
}

/**
 * Membangun isi kamus. `jmdict` berbentuk JMdict JSON (`words`), `kursus` daftar kursus (lihat `bacaKursusJa`).
 * Kata pelajaran dulu menurut urutan materi, lalu entri JMdict menurut urutan aslinya.
 */
export function bangunKamusJa({ jmdict, kursus }) {
  const peta = new Map();
  for (const p of kataPelajaran(kursus)) {
    const kunci = kunciKata(p.tulisan, p.kana);
    const ada = peta.get(kunci);
    if (ada) {
      if (p.idn && !ada.idn.includes(p.idn)) ada.idn.push(p.idn);
      continue;
    }
    peta.set(kunci, { tulisan: p.tulisan, kana: p.kana, romaji: p.romaji, idn: p.idn ? [p.idn] : [], en: '', anak: 1 });
  }

  const sisa = [];
  for (const w of jmdict?.words ?? []) {
    const b = bacaJmdict(w);
    if (!b) continue;
    const ada = peta.get(kunciKata(b.tulisan, b.kana));
    if (ada) {
      if (!ada.en) ada.en = b.en;
      if (!b.anak) ada.anak = 0;
      continue;
    }
    sisa.push(b);
  }

  const kata = [...peta.values()].map((k) => [k.tulisan, k.kana, k.romaji, kanjiDari(k.tulisan), k.idn.join('; '), k.en, k.anak]);
  for (const b of sisa) kata.push([b.tulisan, b.kana, b.romaji, b.kanji, '', b.en, b.anak]);
  return { format: FORMAT_KAMUS_JA, sumber: 'Materi Cilukata dan JMdict (EDRDG, CC BY-SA 4.0)', kata };
}

/**
 * Pemeriksa berkas kamus. Mengembalikan daftar galat (kosong bila lolos): bentuk tiap baris, bacaan kana dan romaji,
 * kanji yang sesuai tulisan, arti yang ada, ukuran, dan (bila `kursus` diberikan) semua kata pelajaran ada di dalamnya.
 */
export function periksaKamusJa(data, { kursus, ukuranByte } = {}) {
  const galat = [];
  if (data?.format !== FORMAT_KAMUS_JA) galat.push(`format harus ${FORMAT_KAMUS_JA}`);
  if (!Array.isArray(data?.kata)) return [...galat, 'kata harus berupa daftar'];
  data.kata.forEach((b, i) => {
    if (!Array.isArray(b) || b.length !== 7 || b.slice(0, 6).some((x) => typeof x !== 'string') || (b[6] !== 0 && b[6] !== 1)) {
      galat.push(`baris ${i} bentuknya salah`);
      return;
    }
    const [tulisan, kana, romaji, kanji, idn, en] = b;
    if (!tulisan) galat.push(`baris ${i} tanpa tulisan`);
    if (!KANA_RE.test(kana)) galat.push(`${tulisan}: bacaan kana kosong atau bukan kana ("${kana}")`);
    if (!ROMAJI_RE.test(romaji)) galat.push(`${tulisan}: romaji tidak valid ("${romaji}")`);
    if (kanji !== kanjiDari(tulisan)) galat.push(`${tulisan}: kanji "${kanji}" tidak sesuai tulisan`);
    if (!idn && !en) galat.push(`${tulisan}: tanpa arti`);
  });
  if (kursus) {
    const ada = new Set(data.kata.filter((b) => b[4]).map((b) => kunciKata(b[0], b[1])));
    for (const p of kataPelajaran(kursus)) {
      if (!ada.has(kunciKata(p.tulisan, p.kana))) galat.push(`kata pelajaran hilang dari kamus: ${p.tulisan} (${p.kana})`);
    }
  }
  if (ukuranByte !== undefined && ukuranByte > MAKS_UKURAN_KAMUS_JA) {
    galat.push(`ukuran ${ukuranByte} byte melewati batas ${MAKS_UKURAN_KAMUS_JA} byte`);
  }
  return galat;
}

/** Jalankan dari baris perintah: bangun dari JMdict, atau (`--periksa`) hanya periksa berkas yang ada. */
function jalankan(args) {
  const kursus = bacaKursusJa(FOLDER_DATA);
  if (args[0] === '--periksa') {
    const teks = fs.readFileSync(BERKAS_HASIL, 'utf8');
    const galat = periksaKamusJa(JSON.parse(teks), { kursus, ukuranByte: Buffer.byteLength(teks) });
    if (galat.length) { console.error(galat.join('\n')); process.exit(1); }
    console.log(`kamus_ja.json lolos periksa: ${JSON.parse(teks).kata.length} kata, ${Buffer.byteLength(teks)} byte`);
    return;
  }
  if (!args[0]) {
    console.error('Pakai: node tools/bangun-kamus-ja.mjs <jmdict-eng.json>   atau   node tools/bangun-kamus-ja.mjs --periksa');
    process.exit(1);
  }
  const jmdict = JSON.parse(fs.readFileSync(args[0], 'utf8'));
  const data = bangunKamusJa({ jmdict, kursus });
  const teks = JSON.stringify(data);
  const galat = periksaKamusJa(data, { kursus, ukuranByte: Buffer.byteLength(teks) });
  if (galat.length) { console.error(galat.join('\n')); process.exit(1); }
  fs.writeFileSync(BERKAS_HASIL, teks);
  const pelajaran = data.kata.filter((b) => b[4]).length;
  console.log(`kamus_ja.json ditulis: ${data.kata.length} kata (${pelajaran} dari pelajaran), ${Buffer.byteLength(teks)} byte`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) jalankan(process.argv.slice(2));
