// Rumus "key" soal: sidik tetap tiap soal, sama dengan `Exercise.contentKey` di aplikasi iOS
// (MandarinApp/Sources/Models/Course.swift). Dipakai oleh salin-materi.mjs dan periksa-materi.mjs.
import { createHash } from 'node:crypto';

/**
 * Menghitung key satu soal.
 * Bagian yang digabung (kosong bila tidak ada): tipe, prompt, question, audio,
 * jawaban (digabung dengan U+001E), dan opsi pertama. Pemisah antarbagian adalah U+001F.
 * Hasil: awalan bahasa ("zh:", "en:", atau "ja:") + 8 byte pertama SHA-256 dalam heksadesimal huruf kecil.
 * @param {object} soal satu soal dari course.json
 * @param {'zh'|'en'|'ja'} bahasa awalan bahasa
 * @returns {string}
 */
export function kunciSoal(soal, bahasa) {
  const bagian = [
    soal.type,
    soal.prompt,
    soal.question,
    soal.audio,
    soal.answer ? soal.answer.join('\u001e') : undefined,
    soal.options ? soal.options[0] : undefined,
  ];
  const teks = bagian.map((b) => b ?? '').join('\u001f');
  const hash = createHash('sha256').update(teks, 'utf8').digest('hex');
  return `${bahasa}:${hash.slice(0, 16)}`;
}

/**
 * Mengisi kolom `key` pada semua soal di `course` (diubah di tempat).
 * Harus dipanggil pada materi asli, sebelum disaring atau diganti nama pelajar.
 * @param {{sections: any[]}} course
 * @param {'zh'|'en'|'ja'} bahasa
 * @returns {number} jumlah soal yang diberi key
 */
export function tambahKunci(course, bahasa) {
  let jumlah = 0;
  for (const bagian of course.sections)
    for (const unit of bagian.units)
      for (const pelajaran of unit.lessons)
        for (const soal of pelajaran.exercises) {
          soal.key = kunciSoal(soal, bahasa);
          jumlah++;
        }
  return jumlah;
}
