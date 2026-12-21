// Membedakan kata dari kalimat pada contoh materi (padanan `VocabReview.isWord` di iOS). Dipakai tombol simpan ke
// kartu hafalan dan ulangan kosakata.
import type { Example } from '@base/entity/course.model';

/** Aksara Han blok dasar, sama dengan `hasHanzi` yang dipakai iOS di sini. */
const HAN = /[\u4E00-\u9FFF]/;
/** Hanya huruf, spasi, apostrof, dan tanda hubung. */
const HURUF = /^[\p{Alphabetic}\p{M} '’-]*$/u;

/** Kata, bukan kalimat: tanpa tanda baca, paling banyak 4 aksara Han atau 3 kata Inggris. */
export function isWord(teks: string, english: boolean): boolean {
  const bagian = teks.split(' ').filter((b) => b !== '');
  if (bagian.length === 0 || HAN.test(teks) === english || !HURUF.test(teks)) return false;
  return english ? bagian.length <= 3 : [...bagian.join('')].length <= 4;
}

/** Contoh yang berupa kata dan punya arti, jadi bisa disimpan atau diulang. */
export function kataDariContoh(contoh: Example, english: boolean): { word: string; py: string; meaning: string } | null {
  if (contoh.id === undefined || !isWord(contoh.hz, english)) return null;
  return { word: contoh.hz, py: contoh.py ?? '', meaning: contoh.id };
}

/** Kunci satu kata (sama dengan `DictEntry.key` dan `VocabReview.Word.id` di iOS). */
export function idKata(word: string, py: string): string {
  return `${word}|${py}`;
}
