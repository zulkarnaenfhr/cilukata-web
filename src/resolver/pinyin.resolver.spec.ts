// Tes pemuat tabel pinyin: memuat sekali, menyimpan di cache, dan tidak menyimpan hasil yang gagal.
import { afterEach, describe, expect, it } from 'vitest';
import { pinyinNyataMentah } from '@base/helper/testing/materi.testing';
import { clearPinyinCache, loadPinyin, pinyinUrl } from './pinyin.resolver';

afterEach(() => clearPinyinCache());

describe('loadPinyin', () => {
  it('memuat tabel dari alamat data/pinyin.json dan memakai cache untuk panggilan berikutnya', async () => {
    const alamat: string[] = [];
    const ambil = (url: string): Promise<unknown> => { alamat.push(url); return Promise.resolve(pinyinNyataMentah()); };
    const a = await loadPinyin(ambil);
    const b = await loadPinyin(ambil);
    expect(a).toBe(b);
    expect(alamat).toEqual([pinyinUrl()]);
    expect(pinyinUrl()).toMatch(/data\/pinyin\.json$/);
    expect(a.polos('你')).toBe('ni');
  });

  it('berkas rusak melempar galat dan tidak masuk cache', async () => {
    await expect(loadPinyin(() => Promise.resolve({ versi: 9 }))).rejects.toThrow(/Tabel pinyin tidak valid/);
    await expect(loadPinyin(() => Promise.reject(new Error('putus')))).rejects.toThrow('putus');
    const ok = await loadPinyin(() => Promise.resolve(pinyinNyataMentah()));
    expect(ok.polos('好')).toBe('hao');
  });
});
