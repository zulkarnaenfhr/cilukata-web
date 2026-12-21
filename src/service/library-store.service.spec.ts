// Tes catatan latihan menulis: dihitung, dikuasai setelah hampir tanpa salah dari ingatan, tersimpan, dan dipulihkan.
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
    expect(new LibraryStore(simpan).snapshot()).toEqual({ writing: {} });
    expect(simpan.getItem('cilukata.library.v1.rusak')).toBe('bukan json');
    expect(validateTulisan({ writing: { 好: { practiced: 2, bestRecall: null, last: 'x' }, 人: { practiced: -1 }, 大: 5 } }))
      .toEqual({ writing: { 好: { practiced: 2, bestRecall: null, last: 'x' } } });
    expect(validateTulisan([])).toBeNull();
    expect(validateTulisan({ writing: 3 })).toBeNull();
  });
});
