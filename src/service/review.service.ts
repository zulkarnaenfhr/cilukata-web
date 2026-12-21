// Daftar soal buku kesalahan, latihan, dan pemanasan. Isinya selalu dicari di materi yang sedang dimuat, jadi bahasa
// lain, materi yang disaring Mode Anak, dan soal yang sudah dihapus tersaring sendiri. Padanan `Review.swift` iOS.
import { allLessons, isRecorded, type Course, type Exercise, type Lesson } from '@base/entity/course.model';
import { adapted } from './grading.service';
import type { Mistake, ProgressStore } from './progress-store.service';

/** Paling banyak soal satu sesi latihan. */
export const BATAS_LATIHAN = 10;
/** Paling banyak soal pemanasan. */
export const BATAS_PEMANASAN = 5;

/** Satu soal di buku beserta catatannya. */
export interface EntriBuku {
  exercise: Exercise;
  mistake: Mistake;
}

/** Soal yang tercatat dan ada di materi: paling sering salah dulu, lalu paling baru salah. */
export function entriBuku(mistakes: Readonly<Record<string, Mistake>>, course: Course): EntriBuku[] {
  if (Object.keys(mistakes).length === 0) return [];
  const temu = new Map<string, EntriBuku>();
  for (const lesson of allLessons(course)) {
    for (const e of lesson.exercises) {
      if (!isRecorded(e) || e.key === undefined || temu.has(e.key)) continue;
      const mistake = mistakes[e.key];
      if (mistake) temu.set(e.key, { exercise: e, mistake });
    }
  }
  return [...temu.entries()]
    .sort(([ka, a], [kb, b]) => b.mistake.wrong - a.mistake.wrong || b.mistake.lastWrong - a.mistake.lastWrong || (ka < kb ? -1 : ka > kb ? 1 : 0))
    .map(([, v]) => v);
}

/** Soal yang disesuaikan (tidak bisa dengar atau bicara), lalu yang hilang dibuang. */
const sesuaikan = (daftar: readonly EntriBuku[], listeningOff: boolean, speakingOff: boolean): Exercise[] =>
  daftar.map((d) => adapted(d.exercise, listeningOff, speakingOff)).filter((e): e is Exercise => e !== null);

/** Soal latihan dari buku: disesuaikan dulu, baru diambil 10 teratas. */
export function soalLatihan(daftar: readonly EntriBuku[], listeningOff: boolean, speakingOff: boolean): Exercise[] {
  return sesuaikan(daftar, listeningOff, speakingOff).slice(0, BATAS_LATIHAN);
}

/** Soal pemanasan: tanpa soal bicara, disesuaikan, lalu 5 teratas. */
export function soalPemanasan(daftar: readonly EntriBuku[], listeningOff: boolean): Exercise[] {
  return sesuaikan(daftar.filter((d) => d.exercise.type !== 'speak'), listeningOff, false).slice(0, BATAS_PEMANASAN);
}

/** Soal pemanasan sebelum `lesson`; kosong berarti langsung ke pelajaran. */
export function pemanasanUntuk(lesson: Lesson, progress: ProgressStore, course: Course, listeningOff: boolean): Exercise[] {
  if (progress.isCompleted(lesson) || progress.warmupShownToday) return [];
  return soalPemanasan(entriBuku(progress.mistakes, course), listeningOff);
}
