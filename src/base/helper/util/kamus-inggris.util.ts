// Kamus Inggris - Indonesia untuk kursus bahasa Inggris: semua kosakata dari kartu "Kata baru" di materi,
// padanan `EnglishDictionaryView` di iOS. Tanpa data tambahan.
import { label } from '@base/helper/message/label.message';
import { allLessons, type Course } from '@base/entity/course.model';

/** Satu kata Inggris dari materi. */
export interface KataInggris {
  word: string;
  reading: string;
  meaning: string;
  unit: string;
}

/** Judul kartu materi yang berisi kosakata. */
const JUDUL_KOSAKATA = 'Kata baru';

/** Kosakata unik seluruh kursus, urut abjad. */
export function daftarKataInggris(course: Course): KataInggris[] {
  const sudah = new Set<string>();
  const hasil: KataInggris[] = [];
  for (const s of course.sections) {
    for (const u of s.units) {
      for (const e of allLessons({ ...course, sections: [{ ...s, units: [u] }] }).flatMap((l) => l.exercises)) {
        if (e.type !== 'info' || e.title !== JUDUL_KOSAKATA) continue;
        for (const x of e.examples ?? []) {
          const kunci = x.hz.toLowerCase();
          if (sudah.has(kunci)) continue;
          sudah.add(kunci);
          hasil.push({ word: x.hz, reading: x.py ?? '', meaning: x.id ?? '', unit: `${label(u.title)} · ${u.zh ?? u.subtitle}` });
        }
      }
    }
  }
  return hasil.sort((a, b) => a.word.localeCompare(b.word, 'en', { sensitivity: 'base' }));
}

/** Kata yang memuat kata kunci (Inggris atau Indonesia); yang diawali kata kunci tampil lebih dulu. */
export function cariKataInggris(semua: readonly KataInggris[], kunci: string): KataInggris[] {
  const q = kunci.trim().toLowerCase();
  if (!q) return [...semua];
  const awalan = (e: KataInggris): number => (e.word.toLowerCase().startsWith(q) || e.meaning.toLowerCase().startsWith(q) ? 0 : 1);
  return semua.filter((e) => e.word.toLowerCase().includes(q) || e.meaning.toLowerCase().includes(q)).sort((a, b) => awalan(a) - awalan(b));
}
