// Tes jadwal berjarak: cocok dengan `LibraryStore.schedule` iOS untuk semua kotak dan penilaian.
import { describe, expect, it } from 'vitest';
import acuan from '@tests/data/acuan-fase2.json';
import { jadwalBerikut, type Penilaian } from './jadwal.service';

describe('jadwalBerikut', () => {
  it('sama dengan keluaran Swift asli (21 kombinasi)', () => {
    const t = 1_700_000_000_000;
    expect(acuan.jadwal).toHaveLength(21);
    for (const [kotak, nilai, baru, detik] of acuan.jadwal as [number, Penilaian, number, number][]) {
      expect(jadwalBerikut(kotak, nilai, t), `${kotak} ${nilai}`).toEqual({ box: baru, due: t + detik * 1000 });
    }
  });
});
