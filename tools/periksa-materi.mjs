// Memeriksa materi di public/ (hasil salin-materi.mjs): jumlah, id unik, kolom wajib tiap jenis soal,
// key soal, dan kecocokan hash dengan ASAL.json. Juga dipanggil oleh tes (tests/data/materi.spec.ts).
//
// Pemakaian:  node tools/periksa-materi.mjs   (keluar dengan kode 1 bila ada galat)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { kunciSoal } from './kunci-soal.mjs';
import { sha256 } from './salin-materi.mjs';

const folderProyek = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

/** Jumlah yang diharapkan untuk tiap kursus (sama dengan materi di aplikasi iOS). */
export const JUMLAH_HARAP = {
  'course.json': { bahasa: 'zh', bagian: 6, unit: 74, pelajaran: 634, soal: 6907 },
  'course_en.json': { bahasa: 'en', bagian: 6, unit: 50, pelajaran: 423, soal: 4215 },
};

/** Nama empat efek suara yang harus ada di public/sounds. */
const WAV = ['complete', 'correct', 'match', 'wrong'];

/** Kolom wajib per jenis soal. Tanda `[]` = daftar tidak boleh kosong. */
const KOLOM_WAJIB = {
  info: ['title'], // body boleh kosong bila ada examples (diperiksa terpisah)
  choice: ['prompt', 'options[]'],
  listen: ['prompt', 'audio', 'options[]'],
  build: ['prompt', 'question', 'answer[]'],
  match: ['prompt', 'pairs[]'],
  dialog: ['title', 'lines[]'],
  speak: ['prompt', 'question'],
  write: ['prompt', 'question', 'answer[]'], // ketik bacaan (hanya materi Jepang)
};

/** True bila nilai berupa teks tidak kosong. */
const teksIsi = (v) => typeof v === 'string' && v.trim() !== '';

/** Memeriksa satu soal dan mengembalikan daftar masalah (teks); kosong = baik. */
export function periksaSoal(soal, bahasa) {
  const masalah = [];
  const wajib = KOLOM_WAJIB[soal.type];
  if (!wajib) return [`jenis soal tidak dikenal: ${soal.type}`];
  for (const kolom of wajib) {
    if (kolom.endsWith('[]')) {
      const nama = kolom.slice(0, -2);
      if (!Array.isArray(soal[nama]) || soal[nama].length === 0) masalah.push(`kolom ${nama} kosong atau hilang`);
    } else if (!teksIsi(soal[kolom])) masalah.push(`kolom ${kolom} kosong atau hilang`);
  }
  if (soal.type === 'choice' || soal.type === 'listen') {
    // Opsi pertama = jawaban benar; harus ada, tidak kosong, dan tidak ganda.
    const opsi = soal.options ?? [];
    if (opsi.length < 2) masalah.push('opsi kurang dari 2');
    if (!teksIsi(opsi[0])) masalah.push('opsi pertama kosong');
    if (new Set(opsi).size !== opsi.length) masalah.push('opsi ganda');
    for (const kolom of ['optionsSub', 'optionsAudio'])
      if (soal[kolom] && soal[kolom].length !== opsi.length) masalah.push(`${kolom} tidak sejajar dengan options`);
  }
  if (soal.type === 'info' && typeof soal.body !== 'string') masalah.push('kolom body hilang');
  if (soal.type === 'info' && !teksIsi(soal.body) && !(soal.examples ?? []).length) masalah.push('kartu tanpa isi (body dan examples kosong)');
  if (soal.type === 'match' && Array.isArray(soal.pairs) && soal.pairs.some((p) => p.length !== 2))
    masalah.push('ada pasangan yang bukan dua isi');
  if (soal.type === 'dialog' && Array.isArray(soal.lines) && soal.lines.some((b) => !b.speaker || !b.hz))
    masalah.push('ada baris dialog tanpa speaker atau hz');
  const harap = kunciSoal(soal, bahasa);
  if (soal.key !== harap) masalah.push(`key salah (ada ${soal.key}, seharusnya ${harap})`);
  return masalah;
}

/**
 * Memeriksa satu berkas kursus. Mengembalikan galat dan ringkasan jumlah.
 * @param {string} nama course.json atau course_en.json
 * @param {object} course isi berkas
 */
export function periksaKursus(nama, course) {
  const galat = [];
  const harap = JUMLAH_HARAP[nama];
  const hitung = { bagian: 0, unit: 0, pelajaran: 0, soal: 0 };
  const idBagian = new Set(), idUnit = new Set(), idPelajaran = new Set();
  /** Mencatat id; galat bila kosong atau sudah dipakai. */
  const catat = (himpunan, id, jenis) => {
    if (!teksIsi(id)) galat.push(`${nama}: ${jenis} tanpa id`);
    else if (himpunan.has(id)) galat.push(`${nama}: id ${jenis} ganda: ${id}`);
    himpunan.add(id);
  };
  for (const bagian of course.sections) {
    hitung.bagian++;
    catat(idBagian, bagian.id, 'bagian');
    for (const unit of bagian.units) {
      hitung.unit++;
      catat(idUnit, unit.id, 'unit');
      for (const pelajaran of unit.lessons) {
        hitung.pelajaran++;
        catat(idPelajaran, pelajaran.id, 'pelajaran');
        if (pelajaran.exercises.length === 0) galat.push(`${nama}: pelajaran ${pelajaran.id} tanpa soal`);
        pelajaran.exercises.forEach((soal, i) => {
          hitung.soal++;
          for (const m of periksaSoal(soal, harap.bahasa)) galat.push(`${nama}: ${pelajaran.id} soal ${i + 1}: ${m}`);
        });
      }
    }
  }
  for (const k of ['bagian', 'unit', 'pelajaran', 'soal'])
    if (hitung[k] !== harap[k]) galat.push(`${nama}: jumlah ${k} ${hitung[k]}, seharusnya ${harap[k]}`);
  return { galat, hitung };
}

/** Memeriksa header wav: "RIFF" ... "WAVE" dan ukuran berkas sesuai kolom ukuran di header. */
export function wavValid(isi) {
  return (
    isi.length > 44 &&
    isi.toString('ascii', 0, 4) === 'RIFF' &&
    isi.toString('ascii', 8, 12) === 'WAVE' &&
    isi.readUInt32LE(4) + 8 === isi.length
  );
}

/**
 * Pemeriksaan penuh folder proyek.
 * @param {string} akar folder proyek (bawaan: proyek ini)
 * @returns {{galat: string[], ringkas: string[]}}
 */
export function periksaMateri(akar = folderProyek) {
  const galat = [];
  const ringkas = [];
  const baca = (p) => fs.readFileSync(path.join(akar, p));
  let asal;
  try {
    asal = JSON.parse(baca('public/data/ASAL.json').toString('utf8'));
  } catch {
    return { galat: ['public/data/ASAL.json tidak ada atau rusak; jalankan npm run salin-materi'], ringkas };
  }
  if (!/^[0-9a-f]{40}$/.test(asal.commit ?? '')) galat.push('ASAL.json: commit tidak valid');
  // Hash dan ukuran tiap berkas harus sama dengan catatan di ASAL.json.
  for (const b of asal.berkas) {
    let isi;
    try {
      isi = baca(b.ke);
    } catch {
      galat.push(`${b.ke}: berkas hilang`);
      continue;
    }
    if (isi.length !== b.ukuran) galat.push(`${b.ke}: ukuran ${isi.length}, di ASAL.json ${b.ukuran}`);
    if (sha256(isi) !== b.sha256) galat.push(`${b.ke}: hash tidak cocok dengan ASAL.json`);
    if (!b.diubah && b.sha256 !== b.sumberSha256) galat.push(`${b.ke}: seharusnya sama dengan sumber`);
  }
  // Isi kursus.
  for (const nama of Object.keys(JUMLAH_HARAP)) {
    let course;
    try {
      course = JSON.parse(baca(`public/data/${nama}`).toString('utf8'));
    } catch {
      galat.push(`${nama}: tidak terbaca`);
      continue;
    }
    const hasil = periksaKursus(nama, course);
    galat.push(...hasil.galat);
    const h = hasil.hitung;
    ringkas.push(`${nama}: ${h.bagian} bagian, ${h.unit} unit, ${h.pelajaran} pelajaran, ${h.soal} soal`);
  }
  // Berkas data lain harus bisa dibaca.
  for (const nama of ['kamus_anak.json', 'cerita_vc.json']) {
    try {
      JSON.parse(baca(`public/data/${nama}`).toString('utf8'));
    } catch {
      galat.push(`${nama}: bukan JSON yang valid`);
    }
  }
  for (const nama of ['05-daftar-saring-anak.txt', '06-daftar-saring-kamus.txt']) {
    try {
      if (baca(`public/data/${nama}`).length === 0) galat.push(`${nama}: kosong`);
    } catch {
      galat.push(`${nama}: berkas hilang`);
    }
  }
  for (const nama of WAV) {
    try {
      if (!wavValid(baca(`public/sounds/${nama}.wav`))) galat.push(`${nama}.wav: header wav tidak valid`);
    } catch {
      galat.push(`${nama}.wav: berkas hilang`);
    }
  }
  return { galat, ringkas };
}

// Dijalankan langsung dari terminal.
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const { galat, ringkas } = periksaMateri();
  ringkas.forEach((r) => console.log(r));
  if (galat.length) {
    console.error(`GAGAL: ${galat.length} masalah`);
    galat.slice(0, 30).forEach((g) => console.error(' - ' + g));
    process.exit(1);
  }
  console.log('periksa-materi: semua baik');
}
