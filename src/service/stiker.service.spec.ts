// Tes aturan stiker: tiap pelajaran punya satu stiker menurut urutannya, dan albumnya dihitung dari pelajaran selesai.
import { describe, expect, it } from 'vitest';
import { albumStiker, SEMUA_STIKER, stikerUntuk } from './stiker.service';

describe('stiker pelajaran', () => {
  it('urutan pelajaran menentukan stikernya, berulang setelah semua jenis habis', () => {
    expect(SEMUA_STIKER).toHaveLength(12);
    expect(new Set(SEMUA_STIKER).size).toBe(12);
    expect([stikerUntuk(0), stikerUntuk(1), stikerUntuk(12), stikerUntuk(13)]).toEqual([SEMUA_STIKER[0], SEMUA_STIKER[1], SEMUA_STIKER[0], SEMUA_STIKER[1]]);
  });

  it('album menghitung stiker per jenis dari pelajaran yang selesai saja', () => {
    const pelajaran = Array.from({ length: 14 }, (_, i) => ({ id: `p${i}` }));
    const selesai = new Set(['p0', 'p1', 'p12']);
    const album = albumStiker(pelajaran, (l) => selesai.has(l.id));
    expect(album.map((s) => s.jenis)).toEqual([...SEMUA_STIKER]);
    expect(album.map((s) => s.jumlah)).toEqual([2, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]);
  });
});
