// Tes pemuat data Video Call: memuat sekali, memeriksa bentuk, dan tidak menyimpan hasil gagal.
import { beforeEach, describe, expect, it } from 'vitest';
import { ceritaNyata, panggilanNyata } from '@base/helper/testing/panggilan.testing';
import { clearPanggilanCache, loadPanggilan } from './panggilan-data.resolver';

describe('loadPanggilan', () => {
  beforeEach(clearPanggilanCache);

  it('mengambil dua berkas sekali saja', async () => {
    const diambil: string[] = [];
    const ambil = async (url: string) => {
      diambil.push(url);
      return url.includes('cerita') ? ceritaNyata() : panggilanNyata();
    };
    expect(Object.keys((await loadPanggilan(ambil)).cerita)).toHaveLength(5);
    await loadPanggilan(ambil);
    expect(diambil).toHaveLength(2);
  });

  it('data rusak melempar galat dan bisa dicoba lagi', async () => {
    await expect(loadPanggilan(async () => ({ versi: 9 }))).rejects.toThrow(/tidak valid/);
    await expect(loadPanggilan(async (url) => (url.includes('cerita') ? { b2: { judul: 'x', babak: [] } } : panggilanNyata()))).rejects.toThrow(/b2/);
    await expect(loadPanggilan(async (url) => (url.includes('cerita') ? ceritaNyata() : panggilanNyata()))).resolves.toBeTruthy();
  });
});
