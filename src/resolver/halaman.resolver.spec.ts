// Tes resolver halaman (peta, panduan unit, pelajaran): hasilnya sebelum halaman digambar.
import { describe, expect, it } from 'vitest';
import { allLessons } from '@base/entity/course.model';
import { sesiUji } from '@base/helper/testing/sesi.testing';
import { resolvePanduanUnit } from './panduan-unit.resolver';
import { resolvePelajaran } from './pelajaran.resolver';
import { resolvePeta } from './peta.resolver';

describe('resolver halaman', () => {
  it('peta: materi Mode Anak (belum memilih) berisi 6 bagian', async () => {
    const course = await resolvePeta(sesiUji());
    expect(course.sections).toHaveLength(6);
  });

  it('panduan unit: unit ada di Mode Dewasa; unit tertutup di Mode Anak dan id ngawur menghasilkan null', async () => {
    const anak = sesiUji();
    expect((await resolvePanduanUnit(anak, 'b18')).temu).toBeNull();
    expect((await resolvePanduanUnit(anak, 'tidak-ada')).temu).toBeNull();
    const dewasa = sesiUji();
    dewasa.modes.chooseAdult();
    expect((await resolvePanduanUnit(dewasa, 'b18')).temu?.unit.id).toBe('b18');
  });

  it('pelajaran: tidak ada, terkunci, dan siap; menunggu daftar suara siap', async () => {
    const sesi = sesiUji();
    const semua = allLessons(await sesi.course());
    expect(await resolvePelajaran(sesi, 'tidak-ada')).toEqual({ status: 'tidak-ada' });
    expect(await resolvePelajaran(sesi, semua[1]!.id)).toEqual({ status: 'terkunci' });
    const siap = await resolvePelajaran(sesi, semua[0]!.id);
    expect(siap.status).toBe('siap');
    expect(sesi.suara.catatan).not.toContain('stop');
  });
});
