// Tes pustaka: catatan menulis (dikuasai, tersimpan, dipulihkan) dan kartu hafalan (simpan, jadwal, data lama, hapus).
import { describe, expect, it, vi } from 'vitest';
import { MemoryStorage } from '@base/security/storage.service';
import { LibraryStore, validateTulisan } from './library-store.service';

describe('LibraryStore (menulis)', () => {
  it('mencatat latihan; dikuasai bila dari ingatan salah paling banyak sekali', () => {
    const toko = new LibraryStore(new MemoryStorage());
    expect(toko.status('好')).toBeUndefined();
    toko.recordWriting('好', 'jiplak', 0);
    expect(toko.status('好')).toMatchObject({ practiced: 1, bestRecall: null });
    expect(toko.dikuasai('好')).toBe(false);
    toko.recordWriting('好', 'ingatan', 3);
    toko.recordWriting('好', 'ingatan', 1);
    toko.recordWriting('好', 'ingatan', 5);
    expect(toko.status('好')).toMatchObject({ practiced: 4, bestRecall: 1 });
    expect(toko.dikuasai('好')).toBe(true);
    expect(toko.jumlahDikuasai(['好', '人'])).toBe(1);
  });

  it('tersimpan, memberi tahu pendengar, dan bisa diganti dari cadangan', () => {
    const simpan = new MemoryStorage();
    const toko = new LibraryStore(simpan, () => new Date('2026-12-21T10:00:00Z'));
    const dengar = vi.fn();
    const berhenti = toko.subscribe(dengar);
    toko.recordWriting('人', 'ingatan', 0);
    berhenti();
    expect(dengar).toHaveBeenCalledTimes(1);
    const lagi = new LibraryStore(simpan);
    expect(lagi.status('人')).toEqual({ practiced: 1, bestRecall: 0, last: '2026-12-21T10:00:00.000Z' });
    const salinan = lagi.snapshot();
    lagi.replaceAll({ writing: {} });
    expect(lagi.status('人')).toBeUndefined();
    lagi.replaceAll(salinan);
    expect(new LibraryStore(simpan).dikuasai('人')).toBe(true);
  });

  it('data rusak diabaikan dan disalin dulu; catatan yang tidak masuk akal dibuang', () => {
    const simpan = new MemoryStorage();
    simpan.setItem('cilukata.library.v1', 'bukan json');
    expect(new LibraryStore(simpan).snapshot()).toEqual({ writing: {}, cards: {} });
    expect(simpan.getItem('cilukata.library.v1.rusak')).toBe('bukan json');
    expect(validateTulisan({ writing: { 好: { practiced: 2, bestRecall: null, last: 'x' }, 人: { practiced: -1 }, 大: 5 } }))
      .toEqual({ writing: { 好: { practiced: 2, bestRecall: null, last: 'x' } }, cards: {} });
    expect(validateTulisan([])).toBeNull();
    expect(validateTulisan({ writing: 3 })).toBeNull();
  });
});

describe('LibraryStore (kartu hafalan)', () => {
  const HARI = 86_400_000;
  const awal = Date.UTC(2026, 11, 21, 3);
  /** Toko dengan jam yang bisa dimajukan. */
  function buat(simpan = new MemoryStorage()) {
    const jam = { t: awal };
    return { jam, simpan, toko: new LibraryStore(simpan, () => new Date(jam.t)) };
  }
  const nihao = { word: '你好', py: 'nǐ hǎo', meaning: 'halo', asal: 'materi' as const };

  it('simpan lalu buang; kartu baru jatuh tempo saat itu juga', () => {
    const { toko, jam } = buat();
    toko.toggleSave(nihao);
    expect(toko.tersimpan('你好|nǐ hǎo')).toBe(true);
    expect(toko.kartu('你好|nǐ hǎo')).toEqual({ ...nihao, box: 0, due: awal, added: awal, reviews: 0, lapses: 0 });
    jam.t += 5;
    toko.toggleSave({ word: '人', py: 'rén', meaning: 'orang', asal: 'kamus' });
    expect(toko.semuaKartu().map((k) => k.word)).toEqual(['人', '你好']);
    toko.toggleSave(nihao);
    expect(toko.semuaKartu().map((k) => k.word)).toEqual(['人']);
    toko.remove('人|rén');
    expect(toko.semuaKartu()).toEqual([]);
  });

  it('penilaian menjadwalkan ulang dan tersimpan; "lupa" dihitung; kartu tak dikenal diabaikan', () => {
    const { toko, simpan } = buat();
    toko.toggleSave(nihao);
    toko.review('你好|nǐ hǎo', 'ingat');
    expect(toko.kartu('你好|nǐ hǎo')).toMatchObject({ box: 1, due: awal + HARI, reviews: 1, lapses: 0 });
    toko.review('你好|nǐ hǎo', 'lupa');
    expect(toko.kartu('你好|nǐ hǎo')).toMatchObject({ box: 0, due: awal + 60_000, reviews: 2, lapses: 1 });
    toko.review('tidak|ada', 'ingat');
    expect(new LibraryStore(simpan).kartu('你好|nǐ hǎo')).toMatchObject({ reviews: 2, lapses: 1 });
  });

  it('data lama tanpa kartu tetap terbaca; kartu rusak dibuang', () => {
    const simpan = new MemoryStorage();
    simpan.setItem('cilukata.library.v1', JSON.stringify({ v: 1, data: { writing: { 好: { practiced: 1, bestRecall: 0, last: 'x' } } } }));
    const toko = new LibraryStore(simpan);
    expect(toko.dikuasai('好')).toBe(true);
    expect(toko.semuaKartu()).toEqual([]);
    const sah = { ...nihao, box: 2, due: 1, added: 1, reviews: 1, lapses: 0 };
    expect(validateTulisan({ writing: {}, cards: { a: sah, b: { ...sah, box: 9 }, c: { word: 1 }, d: null } })?.cards).toEqual({ '你好|nǐ hǎo': sah });
  });

  it('cadangan lama tanpa kartu tidak menghapus kartu; reset menghapus semuanya termasuk salinan rusak', () => {
    const simpan = new MemoryStorage();
    simpan.setItem('cilukata.library.v1', 'rusak');
    const toko = new LibraryStore(simpan);
    toko.toggleSave(nihao);
    toko.recordWriting('好', 'ingatan', 0);
    toko.replaceAll({ writing: {} });
    expect(toko.semuaKartu()).toHaveLength(1);
    toko.recordWriting('好', 'ingatan', 0);
    toko.reset();
    expect(toko.snapshot()).toEqual({ writing: {}, cards: {} });
    expect(simpan.getItem('cilukata.library.v1.rusak')).toBeNull();
    expect(new LibraryStore(simpan).snapshot()).toEqual({ writing: {}, cards: {} });
  });
});
