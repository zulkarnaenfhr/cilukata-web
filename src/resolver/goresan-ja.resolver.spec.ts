// Tes pemuat goresan Jepang: satu berkas utuh diambil sekali dan diingat, kegagalan tidak diingat, dan isi yang bukan
// data goresan ditolak.
import { describe, expect, it } from 'vitest';
import { goresanJepangUrl, PemuatGoresanJepang } from './goresan-ja.resolver';

const berkas = { format: 1, satuan: 'kotak 1024', huruf: { 'あ': [[0, 0, 10, 10]] } };

describe('PemuatGoresanJepang', () => {
  it('mengambil berkas sekali dan mengingat hasilnya', async () => {
    let panggilan = 0;
    const pemuat = new PemuatGoresanJepang(async () => { panggilan++; return berkas; });
    const data = await pemuat.muat();
    await pemuat.muat();
    expect(panggilan).toBe(1);
    expect(data.huruf['あ']).toEqual([[0, 0, 10, 10]]);
  });

  it('kegagalan tidak diingat: pemanggilan berikutnya mencoba lagi', async () => {
    let putus = true;
    const pemuat = new PemuatGoresanJepang(async () => { if (putus) throw new Error('putus'); return berkas; });
    await expect(pemuat.muat()).rejects.toThrow('putus');
    putus = false;
    expect(Object.keys((await pemuat.muat()).huruf)).toEqual(['あ']);
  });

  it('isi yang bukan data goresan Jepang ditolak', async () => {
    const pemuat = new PemuatGoresanJepang(async () => ({ format: 1 }));
    await expect(pemuat.muat()).rejects.toThrow(/tidak valid/);
  });

  it('alamat berkas ada di folder data dan bernama goresan_ja.json', () => {
    expect(goresanJepangUrl()).toMatch(/data\/goresan_ja\.json$/);
  });
});
