// Tes penempatan: diuji per Bagian mulai Bagian 2, lalu disarankan mulai dari bagian pertama yang tidak lulus.
// Padanan `Placement.swift` iOS.
import { allLessons, type Course, type CourseSection, type Exercise } from '@base/entity/course.model';
import { isExaminable, type Pengacak } from './exam.service';
import { adapted } from './grading.service';
import type { LessonRun } from './lesson-run.service';
import type { ProgressStore } from './progress-store.service';

/** Jumlah soal tiap bagian. */
export const SOAL_PER_BAGIAN = 6;
/** Salah paling banyak supaya tetap lanjut (benar 5 dari 6). */
export const SALAH_DIBOLEHKAN = 1;
/** Indeks bagian pertama yang diuji (Bagian 2). */
export const BAGIAN_PERTAMA = 1;

/** Perlu minimal dua bagian supaya ada yang diuji. */
export function tesTersedia(course: Course): boolean {
  return course.sections.length > BAGIAN_PERTAMA;
}

/** Ajakan di Beranda: hanya sebelum ada pelajaran selesai dan selama belum ditutup. */
export function tampilkanAjakan(course: Course, progress: ProgressStore): boolean {
  return !progress.placementDismissed && tesTersedia(course) && !allLessons(course).some((l) => progress.isCompleted(l));
}

/** Soal acak satu bagian, tanpa soal bicara dan tanpa kembar. `reserve` pengganti soal yang terbuang. */
export function pilihSoalTes(bagian: CourseSection, listeningOff: boolean, acak: Pengacak): { questions: Exercise[]; reserve: Exercise[] } {
  const sudah = new Set<string | Exercise>();
  const semua = bagian.units.flatMap((u) => u.lessons).flatMap((l) => l.exercises).flatMap((e) => {
    const a = isExaminable(e) ? adapted(e, listeningOff, false) : null;
    if (a === null || sudah.has(e.key ?? e)) return [];
    sudah.add(e.key ?? e);
    return [a];
  });
  const urut = acak(semua);
  return { questions: urut.slice(0, SOAL_PER_BAGIAN), reserve: urut.slice(SOAL_PER_BAGIAN) };
}

/** Lulus satu bagian. Dihitung dari jumlah salah supaya soal yang terpaksa dilewati tidak merugikan. */
export function lulusBagian(run: Pick<LessonRun, 'correctCount' | 'mistakes'>): boolean {
  return run.correctCount > 0 && run.mistakes <= SALAH_DIBOLEHKAN;
}

/** Indeks bagian berikutnya. null berarti tes selesai dan bagian `index` yang disarankan. */
export function bagianBerikut(index: number, lulus: boolean, jumlahBagian: number): number | null {
  return lulus && index + 1 < jumlahBagian ? index + 1 : null;
}

/**
 * Bagian yang disarankan setelah tes berhenti di `index`. Gagal di bagian pertama yang diuji berarti mulai dari awal,
 * supaya pemula tidak melewati Fondasi.
 */
export function bagianSaran(index: number, lulus: boolean): number {
  return index === BAGIAN_PERTAMA && !lulus ? 0 : index;
}

/** "Mulai di sini": memakai mekanisme lompat, jadi tidak menghapus yang selesai dan tidak mundur. */
export function mulaiDiBagian(bagian: CourseSection, progress: ProgressStore): void {
  const pertama = bagian.units[0]?.lessons[0];
  if (pertama) progress.jump(pertama);
}
