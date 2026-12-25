// Tes ulangan kosakata: kata yang diambil, antrean, jadwal, dan batas kata baru sama dengan iOS (program Swift acuan).
import { createHash } from 'node:crypto';
import { beforeAll, describe, expect, it } from 'vitest';
import acuan from '@tests/data/acuan-fase2.json';
import { materiNyata } from '@base/helper/testing/materi.testing';
import { MemoryStorage } from '@base/security/storage.service';
import { allLessons, type Course } from '@base/entity/course.model';
import { idKata, isWord } from '@base/helper/util/kata.util';
import { ProgressStore } from './progress-store.service';
import { BATAS_SESI, kataUlangan } from './vocab-review.service';

const materi: Record<'zh' | 'en', Course> = {} as never;
beforeAll(() => { materi.zh = materiNyata('mandarin'); materi.en = materiNyata('english'); });

/** Kemajuan dengan jam yang bisa diatur dan sejumlah pelajaran pertama selesai. */
function buat(c: Course, selesai: number, storage = new MemoryStorage()) {
  const jam = { detik: 1_700_000_000 };
  const p = new ProgressStore({ storage, clock: () => new Date(jam.detik * 1000), timeZone: () => 'Asia/Jakarta' });
  for (const l of allLessons(c).slice(0, selesai)) p.finish(l, 0);
  return { jam, p, storage };
}

describe('kata ulangan', () => {
  it('membedakan kata dari kalimat sama dengan Swift', () => {
    for (const [teks, zh, en] of acuan.kata as [string, boolean, boolean][]) {
      expect([isWord(teks, 'mandarin'), isWord(teks, 'english')], teks).toEqual([zh, en]);
    }
  });

  it('diambil dari pelajaran yang selesai saja, tanpa dobel, sama dengan Swift', () => {
    for (const b of ['zh', 'en'] as const) {
      const c = materi[b];
      expect(kataUlangan(c, buat(c, 0).p)).toEqual([]);
      expect(kataUlangan(c, buat(c, 4).p).map((w) => [w.word, w.py, w.meaning])).toEqual(acuan.kataSelesai[b].awal);
      const semua = kataUlangan(c, buat(c, allLessons(c).length).p);
      expect(semua).toHaveLength(acuan.kataSelesai[b].jumlah);
      expect(createHash('sha256').update(semua.map((w) => idKata(w.word, w.py)).join('\n')).digest('hex')).toBe(acuan.kataSelesai[b].sidik);
    }
  });

  it('antrean dari hari ke hari sama dengan Swift (10 kata baru per hari, jatuh tempo dulu, paling banyak 15 sekali duduk)', () => {
    const { jam, p } = buat(materi.zh, 8);
    const kata = kataUlangan(materi.zh, p);
    expect(kata).toHaveLength(acuan.antrean.jumlahKata);
    const antre = () => p.vocabWaiting(kata).map((w) => idKata(w.word, w.py));
    for (const langkah of acuan.antrean.langkah) {
      jam.detik = langkah.t;
      if (langkah.ket === 'tiga dinilai') {
        const tiga = antre().slice(0, 3);
        (['ingat', 'lupa', 'sulit'] as const).forEach((n, i) => p.reviewVocab(tiga[i]!, n));
      }
      if (langkah.ket === 'semua dinilai') for (const id of antre()) p.reviewVocab(id, 'ingat');
      expect(antre(), langkah.ket).toEqual(langkah.antre);
      expect(Math.min(BATAS_SESI, antre().length), langkah.ket).toBe(langkah.sesi);
      expect(p.streak, langkah.ket).toBe(langkah.streak);
    }
  });

  it('jadwal tersimpan tanpa poin, data rusak ditolak, dan atur ulang menghapusnya', () => {
    const { p, storage } = buat(materi.zh, 0);
    p.reviewVocab('人|rén', 'ingat');
    expect(p.xp).toBe(0);
    const lagi = new ProgressStore({ storage });
    expect(Object.keys(lagi.vocab)).toEqual(['人|rén']);
    lagi.resetAll();
    expect(new ProgressStore({ storage }).vocab).toEqual({});
    storage.setItem('cilukata.progress.v1', JSON.stringify({ v: 1, data: { vocab: { a: { box: 'x' } } } }));
    expect(new ProgressStore({ storage }).loadStatus).not.toBe('ok');
  });
});
