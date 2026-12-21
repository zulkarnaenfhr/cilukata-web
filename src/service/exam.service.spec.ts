// Tes ujian akhir unit: jumlah soal, ketersediaan, nilai, dan bagian lemah sama dengan `Exam.swift` iOS.
import { beforeAll, describe, expect, it } from 'vitest';
import acuan from '@tests/data/acuan-fase2.json';
import { acakTetap } from '@base/helper/testing/sesi.testing';
import { materiNyata } from '@base/helper/testing/materi.testing';
import { MemoryStorage } from '@base/security/storage.service';
import { allLessons, type Course, type CourseUnit } from '@base/entity/course.model';
import { ProgressStore } from './progress-store.service';
import {
  bagianLemah, isExaminable, jumlahSoalUjian, lulusUjian, persenUjian, pilihSoalUjian, selesaikanUjian, ujianTersedia,
} from './exam.service';

const materi: Record<'zh' | 'en', Course> = {} as never;
beforeAll(() => { materi.zh = materiNyata('mandarin'); materi.en = materiNyata('english'); });

const semuaUnit = (c: Course): CourseUnit[] => c.sections.flatMap((s) => s.units);
const kemajuan = () => new ProgressStore({ storage: new MemoryStorage(), timeZone: () => 'Asia/Jakarta' });

/** Pengacak Fisher-Yates dengan benih tetap. */
function pengacak(benih: number) {
  const r = acakTetap(benih);
  return <T,>(d: readonly T[]): T[] => {
    const a = [...d];
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j]!, a[i]!]; }
    return a;
  };
}

describe('ujian akhir unit', () => {
  it('jumlah soal dan ketersediaan tiap unit sama dengan Swift', () => {
    for (const b of ['zh', 'en'] as const) {
      const p = kemajuan();
      expect(semuaUnit(materi[b]).filter((u) => ujianTersedia(u, p))).toHaveLength(acuan.ujian[b].belum);
      for (const l of allLessons(materi[b])) p.finish(l, 10);
      expect(semuaUnit(materi[b]).map((u) => [u.id, jumlahSoalUjian(u, false), jumlahSoalUjian(u, true), ujianTersedia(u, p)])).toEqual(acuan.ujian[b].unit);
    }
  });

  it('dilewati tidak dihitung selesai', () => {
    const unit = semuaUnit(materi.zh)[0]!;
    const p = kemajuan();
    p.configure(materi.zh);
    for (const l of unit.lessons.slice(1)) p.finish(l, 10);
    p.jump(unit.lessons[1]!);
    expect(ujianTersedia(unit, p)).toBe(false);
    p.finish(unit.lessons[0]!, 10);
    expect(ujianTersedia(unit, p)).toBe(true);
  });

  it('soal dibagi serata mungkin antar pelajaran, tanpa soal bicara dan pasangkan, sisanya jadi cadangan', () => {
    const unit = semuaUnit(materi.zh)[1]!;
    const { questions, reserve } = pilihSoalUjian(unit, false, pengacak(3));
    expect(questions).toHaveLength(10);
    expect(questions.every(isExaminable)).toBe(true);
    expect(new Set(questions.map((q) => q.key)).size).toBe(10);
    const per = unit.lessons.map((l) => questions.filter((q) => l.exercises.some((e) => e.key === q.key)).length);
    expect(Math.max(...per) - Math.min(...per)).toBeLessThanOrEqual(1);
    expect(reserve.length).toBeGreaterThan(0);
    expect(reserve.some((r) => questions.some((q) => q.key === r.key))).toBe(false);
  });

  it('nilai dibulatkan ke bawah, lulus 80 persen', () => {
    for (const [benar, total, persen, lulus] of acuan.ujian.persen as [number, number, number, boolean][]) {
      expect([persenUjian(benar, total), lulusUjian(persenUjian(benar, total))]).toEqual([persen, lulus]);
    }
  });

  it('bagian lemah: terbanyak dulu, kunci tak dikenal diabaikan (sama dengan Swift)', () => {
    const unit = semuaUnit(materi.zh).find((u) => u.id === acuan.ujian.lemah.unit)!;
    expect(bagianLemah(acuan.ujian.lemah.salah, unit).map((w) => [w.title, w.count])).toEqual(acuan.ujian.lemah.hasil);
  });

  it('nilai terbaik tersimpan, yang lebih rendah tidak menimpa, tanpa jawaban tidak disimpan', () => {
    const unit = semuaUnit(materi.zh)[0]!;
    const p = kemajuan();
    expect(selesaikanUjian({ correctCount: 0, mistakes: 0, missed: [] }, unit, p)).toEqual({ percent: null, weak: [] });
    expect(p.examBest).toEqual({});
    expect(p.streak).toBe(0);
    selesaikanUjian({ correctCount: 9, mistakes: 1, missed: [] }, unit, p);
    selesaikanUjian({ correctCount: 6, mistakes: 4, missed: [] }, unit, p);
    expect(p.examBest[unit.id]).toBe(90);
    expect(p.streak).toBe(1);
    expect(p.xp).toBe(0);
  });
});
