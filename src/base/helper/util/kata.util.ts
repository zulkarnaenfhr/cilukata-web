// Membedakan kata dari kalimat pada contoh materi (padanan `VocabReview.isWord` di iOS). Dipakai tombol simpan ke
// kartu hafalan dan ulangan kosakata.
import type { AppLanguage } from '@base/entity/app-language.model';
import type { Example } from '@base/entity/course.model';
import { adaAksara, adaKana } from './teks.util';

/** Aksara Han blok dasar, sama dengan `hasHanzi` yang dipakai iOS di sini. */
const HAN = /[\u4E00-\u9FFF]/;
/** Hanya huruf, spasi, apostrof, dan tanda hubung. */
const HURUF = /^[\p{Alphabetic}\p{M} '’-]*$/u;

/** Kata, bukan kalimat: tanpa tanda baca, paling banyak 4 aksara Han, 3 kata Inggris, atau 10 aksara Jepang. */
export function isWord(teks: string, bahasa: AppLanguage): boolean {
  const bagian = teks.split(' ').filter((b) => b !== '');
  if (bagian.length === 0 || !HURUF.test(teks)) return false;
  if (bahasa === 'japanese') return bagian.length === 1 && adaAksara(teks) && [...teks].length <= 10;
  if (bahasa === 'english') return !HAN.test(teks) && bagian.length <= 3;
  return HAN.test(teks) && !adaKana(teks) && [...bagian.join('')].length <= 4;
}

/** Contoh yang berupa kata dan punya arti, jadi bisa disimpan atau diulang. */
export function kataDariContoh(contoh: Example, bahasa: AppLanguage): { word: string; py: string; meaning: string } | null {
  if (contoh.id === undefined || !isWord(contoh.hz, bahasa)) return null;
  return { word: contoh.hz, py: contoh.py ?? '', meaning: contoh.id };
}

/** Kunci satu kata (sama dengan `DictEntry.key` dan `VocabReview.Word.id` di iOS). */
export function idKata(word: string, py: string): string {
  return `${word}|${py}`;
}
