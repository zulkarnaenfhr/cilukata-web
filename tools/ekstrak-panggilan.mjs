// Mengekstrak isi Video Call dari kode Swift repo iOS menjadi JSON, dan mencatat keluaran mesin iOS sebagai acuan tes.
// Caranya: berkas Swift ASLI dikompilasi bersama `tools/panggilan/ekstrak.swift`, lalu programnya dijalankan.
// Tidak ada kalimat yang diketik ulang dengan tangan. Repo iOS hanya DIBACA. Butuh macOS dengan `swiftc`.
//
// Pemakaian:  npm run ekstrak-panggilan  (atau node tools/ekstrak-panggilan.mjs [--sumber <folder repo iOS>])
//
// Hasil:
//   public/data/panggilan.json       tokoh, adegan, obrolan bebas berpola, kalimat naskah, cerita Inggris
//   tests/data/acuan-panggilan.json  keluaran mesin iOS asli untuk masukan tetap
//   (cerita panjang Mandarin tetap dari public/data/cerita_vc.json, disalin `salin-materi`)
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const folderTools = path.dirname(fileURLToPath(import.meta.url));
const folderProyek = path.resolve(folderTools, '..');
const SUMBER_BAWAAN = '/Users/zulkarnaenfhr/Belajar/Mandarin';
const AKAR = 'MandarinApp/Sources';

/** Berkas Swift yang dikompilasi apa adanya (blok AI Apple dibuang dulu). */
export const BERKAS_SWIFT = [
  'Models/AppLanguage.swift', 'Models/AppMode.swift', 'Models/CallScenes.swift', 'Models/Course.swift', 'Models/LearnerName.swift',
  'Services/CallStory.swift', 'Services/ContentFilter.swift', 'Services/Conversation.swift', 'Services/EnglishCall.swift',
  'Services/EnglishStories.swift', 'Services/OfflineChatEngine.swift', 'Services/SpeechGrader.swift', 'Services/SpeechPolicy.swift',
];

/**
 * Membuang blok `#if canImport(FoundationModels)` (mesin AI Apple); cabang `#else`-nya dipertahankan.
 * @param {string} teks isi berkas Swift
 */
export function buangBlokAI(teks) {
  const keluar = [];
  /** Tumpukan blok `#if`: null = blok biasa, boolean = blok AI (true selagi di cabang yang dibuang). */
  const tumpukan = [];
  for (const baris of teks.split('\n')) {
    const b = baris.trim();
    if (b.startsWith('#if ')) {
      const ai = b === '#if canImport(FoundationModels)';
      tumpukan.push(ai ? true : null);
      if (ai || tumpukan.slice(0, -1).includes(true)) continue;
    } else if (b === '#else' && typeof tumpukan.at(-1) === 'boolean') {
      tumpukan[tumpukan.length - 1] = false;
      continue;
    } else if (b === '#endif') {
      const atas = tumpukan.pop();
      if (typeof atas === 'boolean' || tumpukan.includes(true)) continue;
    }
    if (!tumpukan.includes(true)) keluar.push(baris);
  }
  return keluar.join('\n');
}

/** Mengambil potongan sumber di antara `awal` (ikut) dan `akhir` (tidak ikut). Galat bila tidak ketemu. */
export function potong(teks, awal, akhir) {
  const i = teks.indexOf(awal);
  const j = i < 0 ? -1 : teks.indexOf(akhir, i + awal.length);
  if (i < 0 || j < 0) throw new Error(`Potongan "${awal}" tidak ditemukan; kode iOS berubah, sesuaikan skrip ekstrak.`);
  return teks.slice(i, j);
}

/** Isi literal `[ ... ]` sesudah penanda `awal` (daftar teks sederhana). */
function daftarTeks(teks, awal) {
  return potong(teks, awal, ']').slice(awal.length) + ']';
}

/** Menyusun `Aturan.swift`: daftar kata kunci yang di kode iOS berada di dalam badan fungsi, disalin apa adanya. */
export function susunAturan(baca) {
  const obrolan = baca('Services/OfflineChatEngine.swift');
  const percakapan = baca('Services/Conversation.swift');
  const cerita = baca('Services/EnglishStories.swift');
  const reaksi = potong(potong(obrolan, 'static func reaction(to', 'return rules.first'), 'let rules', '\n        ]') + '\n        ]';
  const jawaban = potong(potong(obrolan, 'static func answer(to', 'return rules.first'), 'let rules', '\n        ]') + '\n        ]';
  // Aturan jawaban menunjuk kolom data diri (f.name) atau kalimat langsung (Line(...)).
  const isiJawaban = jawaban.slice(jawaban.indexOf('= [') + 2)
    .replace(/\bf\.(\w+)\),/g, '["kata": KATA, "milik": "$1"]),')
    .replace(/Line\("([^"]*)", "([^"]*)"\)\),/g, '["kata": KATA, "baris": kalimat("$1", "$2")]),')
    .replace(/\((\[[^\]]*\]), \["kata": KATA, ([^\n]*)\]\),/g, '["kata": $1, $2],');
  const ulang = potong(percakapan, 'static func asksToRepeat', '\n    }');
  // Dua nama cadangan untuk "salah dengar" di cerita panjang.
  const nama = [...potong(baca('Services/CallStory.swift'), 'private static func misheard', '\n    }')
    .matchAll(/LearnerName\(hz: "[^"]*", py: "[^"]*", id: "[^"]*"\)/g)].map((m) => m[0]);
  if (nama.length !== 2) throw new Error('Nama salah dengar tidak ditemukan; kode iOS berubah, sesuaikan skrip ekstrak.');
  const zh = daftarTeks(ulang, 'if [');
  const en = daftarTeks(ulang, 'return [');
  return [
    '// Dibuat otomatis oleh tools/ekstrak-panggilan.mjs dari sumber iOS.',
    'import Foundation',
    `func aturanReaksi() -> [([String], OfflineChatEngine.Line)] {\n        typealias Line = OfflineChatEngine.Line\n        ${reaksi.replace(', Line)] =', ', Line)] =')}\n        return rules\n}`,
    `func aturanJawaban() -> [[String: Any]] {\n        return ${isiJawaban}\n}`,
    `func mintaUlang() -> [String: [String]] { ["zh": [${zh.replace(/^\[?/, '').replace(/\]$/, '')}], "en": [${en.replace(/^\[?/, '').replace(/\]$/, '')}]] }`,
    `@MainActor func namaSalahDengar() -> [LearnerName] { [${nama.join(', ')}] }`,
    `func lampauLain() -> [String] { [${daftarTeks(cerita, 'Set(irregular.values).union([').replace(/\]$/, '')}] }`,
    `func bukanLampau() -> [String] { [${daftarTeks(cerita, 'notPast: Set<String> = [').replace(/\]$/, '')}] }`,
    `func bolehDasar() -> [String] { [${daftarTeks(cerita, 'baseOK: Set<String> = [').replace(/\]$/, '')}] }`,
    '',
  ].join('\n');
}

/** SHA-256 heksadesimal. */
const sha256 = (isi) => createHash('sha256').update(isi).digest('hex');

/** Kompilasi, jalankan, lalu tulis kedua berkas JSON. */
export function ekstrak({ sumber = SUMBER_BAWAAN, tujuan = folderProyek } = {}) {
  const git = (...a) => execFileSync('git', ['-C', sumber, ...a], { encoding: 'utf8' }).trim();
  const kerja = fs.mkdtempSync(path.join(os.tmpdir(), 'cilukata-panggilan-'));
  try {
    const baca = (rel) => fs.readFileSync(path.join(sumber, AKAR, rel), 'utf8');
    const sumberSwift = [];
    const tulisSwift = (nama, isi) => {
      const p = path.join(kerja, nama);
      fs.writeFileSync(p, isi);
      sumberSwift.push(p);
    };
    for (const rel of BERKAS_SWIFT) tulisSwift(path.basename(rel), buangBlokAI(baca(rel)));
    // Dua bantuan teks yang berada di berkas tampilan/suara iOS.
    const pinyin = potong(baca('Services/Speech.swift'), 'extension String {\n    /// Pinyin', '// MARK: -');
    const hanzi = potong(baca('Views/Exercises/ExerciseViews.swift'), '    /// Apakah teks mengandung Hanzi', '    /// Teks dalam bahasa yang dipelajari');
    const aman = potong(baca('Views/LessonView.swift'), 'extension Array {\n    subscript(safe', '\n}') + '\n}';
    tulisSwift('Bantuan.swift', `import Foundation\n${pinyin}\nextension String {\n${hanzi}}\n${aman}\n`);
    tulisSwift('Aturan.swift', susunAturan(baca));
    tulisSwift('ekstrak.swift', fs.readFileSync(path.join(folderTools, 'panggilan/ekstrak.swift'), 'utf8'));
    for (const nama of ['cerita_vc.json', 'course.json', 'course_en.json']) {
      fs.copyFileSync(path.join(sumber, AKAR, 'Resources', nama), path.join(kerja, nama));
    }
    const program = path.join(kerja, 'ekstrak');
    execFileSync('swiftc', ['-parse-as-library', '-swift-version', '5', '-o', program, ...sumberSwift], { stdio: 'inherit' });
    execFileSync(program, [kerja], { stdio: 'inherit' });

    const asal = {
      commit: git('rev-parse', 'HEAD'),
      berkas: [...BERKAS_SWIFT, 'Services/Speech.swift', 'Views/Exercises/ExerciseViews.swift', 'Views/LessonView.swift'].map((rel) => ({
        dari: `${AKAR}/${rel}`,
        sha256: sha256(fs.readFileSync(path.join(sumber, AKAR, rel))),
        bersihDiSumber: git('status', '--porcelain', '--', `${AKAR}/${rel}`) === '',
      })),
    };
    const data = JSON.parse(fs.readFileSync(path.join(kerja, 'data.json'), 'utf8'));
    const acuan = JSON.parse(fs.readFileSync(path.join(kerja, 'acuan.json'), 'utf8'));
    // Transkrip panjang cukup dibandingkan sidiknya.
    for (const s of acuan.skenario) {
      s.jumlah = s.giliran.length;
      s.sidik = sha256(s.giliran.join('\n')).slice(0, 16);
      delete s.giliran;
    }
    fs.writeFileSync(path.join(tujuan, 'public/data/panggilan.json'), JSON.stringify({ versi: 1, asal, ...data }) + '\n');
    fs.writeFileSync(path.join(tujuan, 'tests/data/acuan-panggilan.json'), JSON.stringify(acuan) + '\n');
    return { data, acuan };
  } finally {
    fs.rmSync(kerja, { recursive: true, force: true });
  }
}

// Dijalankan langsung dari terminal.
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const i = process.argv.indexOf('--sumber');
  const { data, acuan } = ekstrak({ sumber: i >= 0 ? process.argv[i + 1] : SUMBER_BAWAAN });
  console.log(`panggilan.json: ${Object.keys(data.adegan.mandarin).length} adegan Mandarin, ${Object.keys(data.adegan.english).length} adegan Inggris, ${data.ceritaInggris.length} cerita Inggris, ${data.obrolan.pertanyaan.length} pertanyaan obrolan; acuan ${acuan.skenario.length} skenario.`);
}
