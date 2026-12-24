// Bagian Menyimak: tiap percakapan di materi menjadi satu cerita yang bisa didengarkan.
import type { Course, DialogLine } from '@base/entity/course.model';

export interface CeritaSimak {
  /** Id pelajarannya; percakapan kedua dan seterusnya di pelajaran yang sama diberi akhiran "~2", "~3". */
  id: string;
  bagian: string;
  judul: string;
  baris: DialogLine[];
}

/** Semua percakapan sebuah materi, urut seperti di peta. */
export function daftarCerita(course: Course): CeritaSimak[] {
  return course.sections.flatMap((s) => s.units.flatMap((u) => u.lessons.flatMap((l) =>
    l.exercises.filter((e) => e.type === 'dialog' && e.lines?.length).map((e, i) => ({
      id: i ? `${l.id}~${i + 1}` : l.id, bagian: s.title, judul: e.title ?? l.title, baris: e.lines!,
    })))));
}
