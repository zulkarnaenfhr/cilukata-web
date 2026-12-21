// Pencarian unit dan pelajaran di materi, beserta nomor urutnya (untuk warna unit).
import { adaKana } from './kana.util.mjs';
import type { Course, CourseSection, CourseUnit, Lesson } from '@base/entity/course.model';

/** Hasil pencarian unit. */
export interface TemuanUnit {
  unit: CourseUnit;
  bagian: CourseSection;
  /** Urutan unit dari awal materi (untuk warna). */
  indeks: number;
}

/** Mencari unit menurut id; null bila tidak ada (mis. unit tertutup di Mode Anak). */
export function cariUnit(course: Course, id: string): TemuanUnit | null {
  let indeks = 0;
  for (const bagian of course.sections) {
    for (const unit of bagian.units) {
      if (unit.id === id) return { unit, bagian, indeks };
      indeks += 1;
    }
  }
  return null;
}

/** Hasil pencarian pelajaran: pelajarannya dan unit pemiliknya. */
export interface TemuanPelajaran extends TemuanUnit {
  lesson: Lesson;
}

/** Mencari pelajaran menurut id; null bila tidak ada. */
export function cariPelajaran(course: Course, id: string): TemuanPelajaran | null {
  let indeks = 0;
  for (const bagian of course.sections) {
    for (const unit of bagian.units) {
      const lesson = unit.lessons.find((l) => l.id === id);
      if (lesson) return { lesson, unit, bagian, indeks };
      indeks += 1;
    }
  }
  return null;
}

/** Kata yang diintipkan di kartu pelajaran: contoh pertama yang berupa satu kata (bukan kalimat), atau null. */
export function kataIntip(lesson: Lesson): string | null {
  const layak = (s: string): boolean => {
    const t = s.trim();
    if (t === '') return false;
    const batas = adaKana(t) ? 6 : /[\u4e00-\u9fff]/.test(t) ? 4 : 14;
    return [...s].length <= batas && /^[\p{L} ']+$/u.test(s);
  };
  for (const e of lesson.exercises) {
    for (const x of e.examples ?? []) if (layak(x.hz)) return x.hz;
  }
  return null;
}
