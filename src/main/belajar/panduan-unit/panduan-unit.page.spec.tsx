// Tes halaman Panduan unit (T11): judul, kartu panduan, contoh bersuara, pinyin, unit yang tidak ada, bahasa Inggris.
import { afterEach, describe, expect, it } from 'vitest';
import { bukaAlamat, ketuk, tutupSemua } from '@base/helper/testing/main-soal.testing';
import { sesiUji } from '@base/helper/testing/sesi.testing';
import { screen } from '@testing-library/react';

afterEach(tutupSemua);

/** Unit pertama yang punya panduan dengan contoh (opsional: contoh berpinyin). */
async function unitBerPanduan(sesi: ReturnType<typeof sesiUji>, perluPinyin = false) {
  const c = await sesi.course();
  return c.sections.flatMap((s) => s.units).find((u) => u.guide?.some((g) => g.examples?.some((e) => (perluPinyin ? e.py : true))))!;
}

describe('Panduan unit', () => {
  it('menampilkan judul, kartu panduan sebanyak data, contoh dengan tombol suara, dan tombol Tutup', async () => {
    const sesi = sesiUji();
    const unit = await unitBerPanduan(sesi);
    const { akar } = await bukaAlamat(sesi, `/panduan/${encodeURIComponent(unit.id)}`);
    expect(akar.querySelector('h1')?.textContent).toBe(unit.subtitle);
    expect(akar.querySelectorAll('.kartu-panduan')).toHaveLength(unit.guide!.length);
    expect(akar.querySelectorAll('.contoh').length).toBeGreaterThan(0);
    ketuk(akar.querySelector('.contoh .tombol-suara'));
    expect(sesi.suara.catatan.at(-1)).toMatch(/^speak:/);
    expect(document.title).toBe(`Panduan ${unit.title} - Cilukata`);
    expect(document.activeElement).toBe(akar.querySelector('h1'));
    ketuk(screen.getByRole('button', { name: 'Tutup' }));
    expect(window.location.hash).toBe('#/peta');
  });

  it('pinyin hanya tampil bila diaktifkan', async () => {
    const sesi = sesiUji();
    const unit = await unitBerPanduan(sesi, true);
    const a = await bukaAlamat(sesi, `/panduan/${encodeURIComponent(unit.id)}`);
    expect(a.akar.querySelector('.contoh__py')).not.toBeNull();
    sesi.showPinyin = false;
    const b = await bukaAlamat(sesi, `/panduan/${encodeURIComponent(unit.id)}`);
    expect(b.akar.querySelector('.contoh__py')).toBeNull();
  });

  it('meninggalkan halaman menghentikan bacaan yang sedang jalan', async () => {
    const sesi = sesiUji();
    const unit = await unitBerPanduan(sesi);
    await bukaAlamat(sesi, `/panduan/${encodeURIComponent(unit.id)}`);
    sesi.suara.catatan.length = 0;
    ketuk(screen.getByRole('button', { name: 'Tutup' }));
    expect(sesi.suara.catatan).toContain('stop');
  });

  it('unit yang tidak ada atau ditutup di Mode Anak menampilkan keterangan, bukan galat', async () => {
    const { akar } = await bukaAlamat(sesiUji(), '/panduan/tidak-ada');
    expect(akar.querySelector('h1')?.textContent).toBe('Panduan ini tidak ada');
    expect(document.title).toBe('Panduan tidak ada - Cilukata');
    // b18 termasuk 11 unit tertutup di Mode Anak, tetapi ada di Mode Dewasa.
    const anak = await bukaAlamat(sesiUji(), '/panduan/b18');
    expect(anak.akar.querySelector('h1')?.textContent).toBe('Panduan ini tidak ada');
    const dewasa = sesiUji();
    dewasa.modes.chooseAdult();
    const d = await bukaAlamat(dewasa, '/panduan/b18');
    expect(d.akar.querySelector('h1')?.textContent).not.toBe('Panduan ini tidak ada');
  });

  it('panduan bahasa Inggris: contoh berhuruf juga punya tombol suara', async () => {
    const sesi = sesiUji();
    sesi.setLanguage('english');
    const unit = await unitBerPanduan(sesi);
    const { akar } = await bukaAlamat(sesi, `/panduan/${encodeURIComponent(unit.id)}`);
    expect(akar.querySelector('.contoh .tombol-suara')).not.toBeNull();
  });
});
