// Tes tab Menulis (K10): daftar aksara per unit, status, latihan bebas, dan Mode Anak.
import { bukaAlamat, ketuk, tutupSemua } from '@base/helper/testing/main-soal.testing';
import { sesiUji, tunggu } from '@base/helper/testing/sesi.testing';
import { fireEvent, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

afterEach(tutupSemua);

async function buka(sesi = sesiUji()) {
  const h = await bukaAlamat(sesi, '/menulis');
  await waitFor(() => expect(h.akar.querySelector('.tulis__unit')).not.toBeNull(), { timeout: 4000 });
  return { ...h, sesi };
}

describe('tab Menulis', () => {
  it('menampilkan jumlah dikuasai, tombol lanjutkan, dan aksara tiap unit dengan tautan latihan', async () => {
    const { akar } = await buka();
    expect(document.title).toBe('Menulis - Cilukata');
    expect(screen.getByRole('link', { name: 'Menulis' }).getAttribute('aria-current')).toBe('page');
    expect(screen.getByText(/^0 dari \d+ karakter dikuasai$/)).toBeTruthy();
    expect(screen.getByRole('button', { name: /^Lanjutkan: / })).toBeTruthy();
    expect(screen.getByRole('link', { name: '妈, Belum' }).getAttribute('href')).toBe(`#/menulis/huruf/${encodeURIComponent('妈')}`);
    expect(akar.querySelectorAll('.tulis__unit').length).toBeGreaterThan(50);
  });

  it('status aksara mengikuti catatan latihan', async () => {
    const sesi = sesiUji();
    sesi.library.recordWriting('妈', 'ingatan', 0);
    sesi.library.recordWriting('中', 'jiplak', 0);
    await buka(sesi);
    expect(screen.getByRole('link', { name: '妈, Dikuasai' })).toBeTruthy();
    expect(screen.getByRole('link', { name: '中, Pernah dilatih' })).toBeTruthy();
    expect(screen.getByText(/^1 dari \d+ karakter dikuasai$/)).toBeTruthy();
  });

  it('latihan dari Hanzi yang diketik membuka sesi; tombol mati tanpa Hanzi', async () => {
    await buka();
    const isian = screen.getByRole('textbox', { name: 'Hanzi yang mau dilatih' });
    const latih = screen.getByRole('button', { name: 'Latih' }) as HTMLButtonElement;
    fireEvent.change(isian, { target: { value: 'abc' } });
    expect(latih.disabled).toBe(true);
    fireEvent.change(isian, { target: { value: '我爱' } });
    ketuk(latih);
    await tunggu(20);
    expect(window.location.hash).toBe(`#/menulis/latihan/${encodeURIComponent('我爱')}`);
  });

  it('kursus Inggris tidak punya latihan menulis', async () => {
    const sesi = sesiUji();
    sesi.setLanguage('english');
    const { akar } = await bukaAlamat(sesi, '/menulis');
    await waitFor(() => expect(akar.textContent).toContain('hanya untuk kursus Mandarin'));
  });
});
