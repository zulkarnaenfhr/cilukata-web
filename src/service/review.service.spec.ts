// Tes buku kesalahan, latihan, dan pemanasan: urutan dan pilihan soal sama dengan `Review.swift` iOS.
import { beforeAll, describe, expect, it } from 'vitest';
import acuan from '@tests/data/acuan-fase2.json';
import { materiNyata } from '@base/helper/testing/materi.testing';
import { MemoryStorage } from '@base/security/storage.service';
import { allLessons, type Course, type Exercise } from '@base/entity/course.model';
import { ProgressStore } from './progress-store.service';
import { entriBuku, pemanasanUntuk, soalLatihan, soalPemanasan } from './review.service';

let course: Course;
beforeAll(() => { course = materiNyata('mandarin'); });

/** Kemajuan dengan jam yang bisa diatur. */
function buat() {
  const jam = { detik: 1_700_000_000 };
  const p = new ProgressStore({ storage: new MemoryStorage(), clock: () => new Date(jam.detik * 1000), timeZone: () => 'Asia/Jakarta' });
  return { jam, p };
}

/** Kunci dan jenis, seperti keluaran program Swift. */
const ringkas = (soal: readonly Exercise[]) => soal.map((e) => [e.key, e.type]);

/** Buku yang diisi dengan urutan yang sama seperti program Swift. */
function bukuAcuan() {
  const { jam, p } = buat();
  for (const [key, detik] of acuan.buku.catatan as [string, number][]) { jam.detik = detik; p.noteAnswer(key, false); }
  return { jam, p };
}

describe('buku kesalahan', () => {
  it('urutan: paling sering salah, lalu paling baru salah (sama dengan Swift)', () => {
    const { p } = bukuAcuan();
    expect(entriBuku(p.mistakes, course).map((d) => [d.exercise.key, d.mistake.wrong])).toEqual(acuan.buku.entri);
  });

  it('latihan: paling banyak 10, disesuaikan dulu (sama dengan Swift untuk keempat keadaan)', () => {
    const daftar = entriBuku(bukuAcuan().p.mistakes, course);
    for (const [dengar, bicara, harapan] of acuan.buku.latihan as [boolean, boolean, string[][]][]) {
      expect(ringkas(soalLatihan(daftar, dengar, bicara))).toEqual(harapan);
    }
  });

  it('pemanasan: tanpa soal bicara, paling banyak 5 (sama dengan Swift)', () => {
    const daftar = entriBuku(bukuAcuan().p.mistakes, course);
    for (const [dengar, harapan] of acuan.buku.pemanasan as [boolean, string[][]][]) {
      expect(ringkas(soalPemanasan(daftar, dengar))).toEqual(harapan);
    }
  });

  it('pemanasan hanya untuk pelajaran belum selesai, sekali sehari, dan besok muncul lagi', () => {
    const { jam, p } = bukuAcuan();
    const [satu, dua] = allLessons(course);
    expect(pemanasanUntuk(satu!, p, course, false).length).toBeGreaterThan(0);
    p.finish(satu!, 10);
    expect(pemanasanUntuk(satu!, p, course, false)).toEqual([]);
    p.markWarmupShown();
    expect(pemanasanUntuk(dua!, p, course, false)).toEqual([]);
    jam.detik += 86_400;
    expect(pemanasanUntuk(dua!, p, course, false).length).toBeGreaterThan(0);
    expect(pemanasanUntuk(dua!, buat().p, course, false)).toEqual([]);
  });
});
