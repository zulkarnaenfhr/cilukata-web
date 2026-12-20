// Pembantu tes: membaca materi nyata dari public/data tanpa jaringan.
import fs from 'node:fs';
import path from 'node:path';
import type { AppLanguage } from '../../src/models/app-language';
import { languageInfo } from '../../src/models/app-language';
import { allLessons, type Course, type Exercise } from '../../src/models/course';
import { parseCourse } from '../../src/services/course-loader';

/** Cache materi mentah per bahasa supaya tiap berkas tes tidak membaca ulang 3,6 MB. */
const cache = new Map<AppLanguage, Course>();

/** Materi asli satu bahasa dari public/data (jangan diubah). */
export function materiNyata(language: AppLanguage): Course {
  let c = cache.get(language);
  if (!c) {
    const berkas = path.join(process.cwd(), 'public', 'data', languageInfo(language).courseFile);
    c = parseCourse(JSON.parse(fs.readFileSync(berkas, 'utf8')));
    cache.set(language, c);
  }
  return c;
}

/** Semua soal sebuah kursus, berurutan. */
export function semuaSoal(c: Course): Exercise[] {
  return allLessons(c).flatMap((l) => l.exercises);
}

/** Soal contoh dengan kolom bebas; dipakai tes aturan kecil. */
export function soal(type: Exercise['type'], isi: Partial<Exercise> = {}): Exercise {
  return { type, ...isi };
}
