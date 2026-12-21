// Tes pemuat potongan kamus: alamat berversi, simpanan di memori, dan coba lagi sesudah gagal.
import { describe, expect, it, vi } from 'vitest';
import { PemuatKamus } from './kamus.resolver';

const INDEKS = { versi: 'abc123', jumlah: { kata: 1, huruf: 1, kalimat: 1 }, barisPerBerkas: 500, py: ['a'], baris: 1, en: ['a'], isi: ['一'], huruf: ['一'] };

describe('PemuatKamus', () => {
  it('mengambil daftar isi sekali, lalu potongan dengan ?v=versi, sekali per berkas', async () => {
    const ambil = vi.fn((url: string) => Promise.resolve(url.includes('indeks') ? INDEKS : [url]));
    const p = new PemuatKamus(ambil);
    await Promise.all([p.ambil('py/000.json'), p.ambil('py/000.json'), p.ambil('id.json')]);
    expect(ambil.mock.calls.map((c) => c[0])).toEqual(['/data/kamus/indeks.json', '/data/kamus/py/000.json?v=abc123', '/data/kamus/id.json?v=abc123']);
  });

  it('kegagalan tidak disimpan: percobaan berikutnya mengambil lagi', async () => {
    let gagal = true;
    const ambil = vi.fn((url: string) => (gagal ? Promise.reject(new Error('putus')) : Promise.resolve(url.includes('indeks') ? INDEKS : [1])));
    const p = new PemuatKamus(ambil);
    await expect(p.ambil('id.json')).rejects.toThrow('putus');
    gagal = false;
    await expect(p.ambil('id.json')).resolves.toEqual([1]);
  });

  it('daftar isi yang bentuknya salah ditolak', async () => {
    const p = new PemuatKamus(() => Promise.resolve({ hai: 1 }));
    await expect(p.indeks()).rejects.toThrow('Daftar isi kamus');
  });
});
