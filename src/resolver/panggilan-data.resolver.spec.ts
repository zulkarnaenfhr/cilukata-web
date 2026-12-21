// Tes pemuat data Video Call: memuat sekali, memeriksa bentuk, dan tidak menyimpan hasil gagal.
import { beforeEach, describe, expect, it } from 'vitest';
import { ceritaNyata, jepangNyata, panggilanDasarNyata } from '@base/helper/testing/panggilan.testing';
import { clearPanggilanCache, loadPanggilan } from './panggilan-data.resolver';

/** Isi berkas nyata sesuai alamatnya. */
const nyata = (url: string): unknown => {
  if (url.includes('cerita')) return ceritaNyata();
  return url.includes('panggilan_ja') ? jepangNyata() : panggilanDasarNyata();
};

describe('loadPanggilan', () => {
  beforeEach(clearPanggilanCache);

  it('mengambil tiga berkas (termasuk Jepang) sekali saja', async () => {
    const diambil: string[] = [];
    const ambil = async (url: string) => {
      diambil.push(url);
      return nyata(url);
    };
    const hasil = await loadPanggilan(ambil);
    expect(Object.keys(hasil.cerita)).toHaveLength(5);
    expect(hasil.data.tokoh.japanese.length).toBeGreaterThan(0);
    expect(hasil.data.topikJepang.map((t) => t.id)).toContain('ja-perkenalan');
    await loadPanggilan(ambil);
    expect(diambil).toHaveLength(3);
  });

  it('data rusak melempar galat dan bisa dicoba lagi', async () => {
    await expect(loadPanggilan(async () => ({ versi: 9 }))).rejects.toThrow(/tidak valid/);
    await expect(loadPanggilan(async (url) => (url.includes('cerita') ? { b2: { judul: 'x', babak: [] } } : nyata(url)))).rejects.toThrow(/b2/);
    await expect(loadPanggilan(async (url) => (url.includes('panggilan_ja') ? { versi: 1 } : nyata(url)))).rejects.toThrow(/Jepang tidak valid/);
    await expect(loadPanggilan(async (url) => nyata(url))).resolves.toBeTruthy();
  });
});
