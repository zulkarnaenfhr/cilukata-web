// Ulangan kosakata: kata dari pelajaran yang sudah diselesaikan, diulang dengan jadwal berjarak. Jadwalnya disimpan di
// `ProgressStore`, terpisah dari kartu hafalan. Padanan `VocabReview.swift` iOS.
import { allLessons, type Course } from '@base/entity/course.model';
import { bahasaPelajaran } from '@base/entity/app-language.model';
import { idKata, kataDariContoh } from '@base/helper/util/kata.util';
import type { ProgressStore } from './progress-store.service';

/** Paling banyak kartu satu sesi. */
export const BATAS_SESI = 15;

/** Satu kata yang diajarkan. */
export interface KataUlangan {
  word: string;
  py: string;
  meaning: string;
}

/**
 * Kata di contoh kartu materi pelajaran yang selesai (yang dilewati tidak), tanpa dobel. `course` sudah sesuai bahasa
 * dan mode, jadi tidak perlu disaring lagi.
 */
export function kataUlangan(course: Course, progress: ProgressStore): KataUlangan[] {
  const pelajaran = allLessons(course);
  const bahasa = bahasaPelajaran(pelajaran[0]?.id ?? '');
  const temu = new Map<string, KataUlangan>();
  for (const lesson of pelajaran) {
    if (!progress.isCompleted(lesson)) continue;
    for (const contoh of lesson.exercises.flatMap((e) => e.examples ?? [])) {
      const kata = kataDariContoh(contoh, bahasa);
      if (kata && !temu.has(idKata(kata.word, kata.py))) temu.set(idKata(kata.word, kata.py), kata);
    }
  }
  return [...temu.values()];
}
