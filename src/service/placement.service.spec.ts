// Tes aturan tes penempatan: pemilihan soal, kelulusan, saran, dan lompat sama dengan `Placement.swift` iOS.
import { beforeAll, describe, expect, it } from 'vitest';
import acuan from '@tests/data/acuan-fase2.json';
import { materiNyata } from '@base/helper/testing/materi.testing';
import { MemoryStorage } from '@base/security/storage.service';
import { allLessons, type Course } from '@base/entity/course.model';
import { ProgressStore } from './progress-store.service';
import {
  bagianBerikut, bagianSaran, lulusBagian, mulaiDiBagian, pilihSoalTes, tampilkanAjakan, tesTersedia,
} from './placement.service';

const materi: Record<'zh' | 'en', Course> = {} as never;
beforeAll(() => { materi.zh = materiNyata('mandarin'); materi.en = materiNyata('english'); });

/** Pengacak yang tidak mengacak (cukup untuk menghitung). */
const diam = <T,>(d: readonly T[]): T[] => [...d];
const kemajuan = (c: Course) => {
  const p = new ProgressStore({ storage: new MemoryStorage() });
  p.configure(c);
  return p;
};

describe('tes penempatan', () => {
  it('jumlah soal tiap bagian (termasuk cadangan) sama dengan Swift, dengan dan tanpa soal dengar', () => {
    for (const b of ['zh', 'en'] as const) {
      const hasil = materi[b].sections.map((s) => {
        const a = pilihSoalTes(s, false, diam);
        const c = pilihSoalTes(s, true, diam);
        return [a.questions.length, a.questions.length + a.reserve.length, c.questions.length + c.reserve.length];
      });
      expect(hasil).toEqual(acuan.penempatan[b].bagian);
    }
  });

  it('bagian berikut dan saran sama dengan Swift', () => {
    for (const b of ['zh', 'en'] as const) {
      const n = materi[b].sections.length;
      for (const [i, lulus, berikut, saran] of acuan.penempatan[b].saran as [number, boolean, number | null, number][]) {
        expect([bagianBerikut(i, lulus, n), bagianSaran(i, lulus)], `${b} ${i} ${lulus}`).toEqual([berikut, saran]);
      }
    }
  });

  it('lulus bila ada yang benar dan salah paling banyak satu', () => {
    for (const [benar, salah, lulus] of acuan.lulus as [number, number, boolean][]) {
      expect(lulusBagian({ correctCount: benar, mistakes: salah }), `${benar}/${salah}`).toBe(lulus);
    }
  });

  it('ajakan hanya sebelum ada yang selesai dan belum ditutup; kursus satu bagian tidak punya tes', () => {
    const c = materi.zh;
    const p = kemajuan(c);
    expect(tampilkanAjakan(c, p)).toBe(true);
    p.finish(allLessons(c)[0]!, 10);
    expect(tampilkanAjakan(c, p)).toBe(false);
    const q = kemajuan(c);
    q.dismissPlacement();
    expect(tampilkanAjakan(c, q)).toBe(false);
    expect(tesTersedia({ title: 't', sections: c.sections.slice(0, 1) })).toBe(false);
  });

  it('"Mulai di sini" melewati tanpa menghapus yang selesai dan tidak memundurkan', () => {
    const c = materi.zh;
    const p = kemajuan(c);
    const semua = allLessons(c);
    p.finish(semua[0]!, 10);
    mulaiDiBagian(c.sections[2]!, p);
    const pertama = c.sections[2]!.units[0]!.lessons[0]!;
    expect(p.currentLesson()?.id).toBe(pertama.id);
    expect(p.isCompleted(semua[0]!)).toBe(true);
    expect(p.xp).toBe(10);
    mulaiDiBagian(c.sections[1]!, p);
    expect(p.currentLesson()?.id).toBe(pertama.id);
  });
});
