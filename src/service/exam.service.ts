// Ujian akhir unit: soal diambil dari unit itu saja, dijawab satu kali, lulus 80%. Padanan `Exam.swift` iOS.
import { isRecorded, type CourseUnit, type Exercise } from '@base/entity/course.model';
import { adapted } from './grading.service';
import type { LessonRun } from './lesson-run.service';
import type { ProgressStore } from './progress-store.service';

/** Jumlah soal ujian. */
export const JUMLAH_UJIAN = 10;
/** Persentase paling rendah untuk lulus. */
export const PERSEN_LULUS = 80;

/** Pengacak daftar (mengembalikan salinan); sesi memberikan miliknya. */
export type Pengacak = <T>(daftar: readonly T[]) => T[];

/** Soal yang boleh masuk ujian dan tes penempatan: yang dinilai dan bukan soal bicara. */
export function isExaminable(e: Exercise): boolean {
  return isRecorded(e) && e.type !== 'speak';
}

/** Soal per pelajaran. Soal yang sama di dua pelajaran hanya dihitung pada yang pertama. */
function kelompok(unit: CourseUnit, listeningOff: boolean): Exercise[][] {
  const sudah = new Set<string | Exercise>();
  return unit.lessons.map((lesson) => lesson.exercises.flatMap((e) => {
    const a = isExaminable(e) ? adapted(e, listeningOff, false) : null;
    if (a === null || sudah.has(e.key ?? e)) return [];
    sudah.add(e.key ?? e);
    return [a];
  }));
}

/** Jumlah soal ujian unit ini: sebanyak yang tersedia, paling banyak 10. */
export function jumlahSoalUjian(unit: CourseUnit, listeningOff: boolean): number {
  return Math.min(JUMLAH_UJIAN, kelompok(unit, listeningOff).reduce((n, k) => n + k.length, 0));
}

/** Semua pelajaran unit benar-benar selesai (dilewati tidak dihitung) dan ada soal yang bisa diujikan. */
export function ujianTersedia(unit: CourseUnit, progress: ProgressStore): boolean {
  return unit.lessons.every((l) => progress.isCompleted(l)) && unit.lessons.some((l) => l.exercises.some(isExaminable));
}

/** Bergiliran antar pelajaran supaya merata. `reserve` adalah pengganti bila ada soal yang terbuang. */
export function pilihSoalUjian(unit: CourseUnit, listeningOff: boolean, acak: Pengacak): { questions: Exercise[]; reserve: Exercise[] } {
  const tumpukan = acak(kelompok(unit, listeningOff).map((k) => acak(k)));
  const urut: Exercise[] = [];
  while (tumpukan.some((t) => t.length > 0)) for (const t of tumpukan) { const e = t.pop(); if (e) urut.push(e); }
  return { questions: acak(urut.slice(0, JUMLAH_UJIAN)), reserve: urut.slice(JUMLAH_UJIAN) };
}

/** Persentase, dibulatkan ke bawah. */
export function persenUjian(benar: number, total: number): number {
  return total === 0 ? 0 : Math.floor((benar * 100) / total);
}

/** Lulus bila persentase mencapai batas. */
export function lulusUjian(persen: number): boolean {
  return persen >= PERSEN_LULUS;
}

/** Pelajaran yang soalnya salah, terbanyak dulu. */
export function bagianLemah(missed: readonly string[], unit: CourseUnit): { title: string; count: number }[] {
  const hitung = new Map<number, number>();
  for (const key of missed) {
    const i = unit.lessons.findIndex((l) => l.exercises.some((e) => e.key === key));
    if (i >= 0) hitung.set(i, (hitung.get(i) ?? 0) + 1);
  }
  return [...hitung].sort(([ia, a], [ib, b]) => b - a || ia - ib).map(([i, count]) => ({ title: unit.lessons[i]!.title, count }));
}

/** Hasil satu percobaan ujian. `percent` null: tidak ada yang dijawab, jadi tidak disimpan. */
export interface HasilUjian {
  percent: number | null;
  weak: { title: string; count: number }[];
}

/** Menilai dan menyimpan satu percobaan yang selesai. */
export function selesaikanUjian(run: Pick<LessonRun, 'correctCount' | 'mistakes' | 'missed'>, unit: CourseUnit, progress: ProgressStore): HasilUjian {
  const total = run.correctCount + run.mistakes;
  if (total === 0) return { percent: null, weak: [] };
  const percent = persenUjian(run.correctCount, total);
  progress.finishExam(unit.id, percent);
  return { percent, weak: bagianLemah(run.missed, unit) };
}
