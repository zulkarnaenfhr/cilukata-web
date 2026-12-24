// Tes alur ulangan kosakata: tombol di peta, sesi, kartu yang lupa kembali, dan jatah habis.
import { screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { bukaAlamat, ketuk, klik, sesiKecil, tutupSemua } from '@base/helper/testing/main-soal.testing';
import type { Exercise } from '@base/entity/course.model';

afterEach(tutupSemua);

const MATERI: Exercise = {
  type: 'info', prompt: 'Kata baru',
  examples: [{ hz: '人', py: 'rén', id: 'orang' }, { hz: '大', py: 'dà', id: 'besar' }, { hz: '我很好。', py: 'wǒ hěn hǎo', id: 'aku baik' }],
};

describe('Ulangan kosakata', () => {
  it('tombol muncul setelah ada pelajaran selesai; lupa kembali ke akhir; selesai menghitung yang diingat', async () => {
    const sesi = sesiKecil([MATERI]);
    await bukaAlamat(sesi, '/peta');
    expect(screen.queryByRole('button', { name: /Ulangan kosakata/ })).toBeNull();

    sesi.progress.finish({ id: 't-1' }, 10);
    const peta = await bukaAlamat(sesi, '/peta');
    expect(peta.akar).toBeTruthy();
    ketuk(screen.getByRole('button', { name: 'Ulangan kosakata · 2 kartu' }));
    await waitFor(() => expect(window.location.hash).toBe('#/ulangan'));

    const { akar } = await bukaAlamat(sesi, '/ulangan');
    expect(akar.textContent).toContain('2 tersisa');
    expect(akar.querySelector('.ulang__kata')?.textContent).toBe('人');
    expect(akar.textContent).not.toContain('orang');
    klik(akar, 'Tampilkan jawaban');
    expect(akar.textContent).toContain('orang');
    klik(akar, 'Lupa');
    expect(akar.querySelector('.ulang__kata')?.textContent).toBe('大');
    klik(akar, 'Tampilkan jawaban');
    klik(akar, 'Ingat');
    expect(akar.textContent).toContain('1 tersisa');
    klik(akar, 'Tampilkan jawaban');
    klik(akar, 'Sulit');
    expect(akar.textContent).toContain('Selesai.');
    expect(akar.textContent).toContain('2 kartu diulas.');
    expect(sesi.progress.xp).toBe(10);
    klik(akar, 'Kembali');
    await waitFor(() => expect(window.location.hash).toBe('#/peta'));
    const lagi = await bukaAlamat(sesi, '/peta');
    expect(lagi.akar.textContent).not.toContain('Ulangan kosakata ·');
  });
});
