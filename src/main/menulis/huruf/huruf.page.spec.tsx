// Tes latihan satu aksara (K10): pindah tahap, menulis sampai selesai, dan dicatat.
import { gores, pasangUkuranKisi } from '@base/helper/testing/gores.testing';
import { bukaAlamat, ketuk, tutupSemua } from '@base/helper/testing/main-soal.testing';
import { sesiUji } from '@base/helper/testing/sesi.testing';
import { alamatTulis } from '@base/helper/util/alamat-kamus.util';
import { screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

afterEach(async () => { vi.restoreAllMocks(); await tutupSemua(); });

describe('latihan satu aksara', () => {
  it('lihat, lalu dari ingatan: menulis semua goresan tercatat dan bisa diulang', async () => {
    pasangUkuranKisi();
    const sesi = sesiUji();
    const data = (await sesi.kamus.strokes('人'))!;
    await bukaAlamat(sesi, alamatTulis('人'));
    await waitFor(() => screen.getByRole('img', { name: 'Urutan goresan 人, 2 goresan' }), { timeout: 3000 });
    ketuk(screen.getByRole('radio', { name: 'Dari ingatan' }));
    const papan = screen.getByRole('img', { name: 'Papan menulis 人' });
    for (const m of data.medians) gores(papan, m);
    expect(screen.getByText('Tepat semua.')).toBeTruthy();
    expect(sesi.library.status('人')).toMatchObject({ practiced: 1, bestRecall: 0 });
    expect(sesi.progress.displayStreak).toBe(1);
    expect(sesi.efek.diputar).toEqual(['correct']);
    ketuk(screen.getByRole('button', { name: 'Ulangi' }));
    expect(screen.queryByText('Tepat semua.')).toBeNull();
    expect(screen.getByText('Goresan 1 dari 2')).toBeTruthy();
  });

  it('aksara tanpa data goresan memberi keterangan', async () => {
    const { akar } = await bukaAlamat(sesiUji(), alamatTulis('A'));
    await waitFor(() => expect(akar.textContent).toContain('Tidak ada aksara yang bisa dilatih'), { timeout: 3000 });
  });
});
