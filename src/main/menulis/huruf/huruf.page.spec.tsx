// Tes latihan satu aksara (K10): pindah tahap, menulis sampai selesai, dan dicatat.
import { gores, pasangUkuranKisi } from '@base/helper/testing/gores.testing';
import { bukaAlamat, ketuk, tutupSemua } from '@base/helper/testing/main-soal.testing';
import { sesiUji, tunggu } from '@base/helper/testing/sesi.testing';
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
    await waitFor(() => screen.getByRole('img', { name: 'Papan menulis 人' }), { timeout: 3000 });
    ketuk(screen.getByRole('button', { name: 'Lihat contoh' }));
    await waitFor(() => screen.getByRole('img', { name: 'Urutan goresan 人, 2 goresan' }), { timeout: 3000 });
    ketuk(screen.getByRole('button', { name: 'Tulis dari ingatan' }));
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

describe('latihan satu aksara Jepang (data goresan nyata)', () => {
  it('あ: lihat, lalu dari ingatan; goresan benar diterima, goresan salah ditolak, lalu semua tercatat', async () => {
    pasangUkuranKisi();
    const sesi = sesiUji();
    sesi.progress.setLanguage('japanese');
    expect(sesi.modes.restricted).toBe(true);
    const data = (await sesi.goresanJepang()).strokes('あ')!;
    await bukaAlamat(sesi, alamatTulis('あ'));
    await waitFor(() => screen.getByRole('img', { name: 'Papan menulis あ' }), { timeout: 3000 });
    ketuk(screen.getByRole('button', { name: 'Tulis dari ingatan' }));
    const papan = screen.getByRole('img', { name: 'Papan menulis あ' });
    // Goresan yang salah: garis mendatar di bagian bawah kotak, jauh dari goresan pertama.
    gores(papan, [{ x: 100, y: 1000 }, { x: 900, y: 1000 }]);
    expect(screen.getByRole('status').textContent).toBe('Belum tepat, coba lagi.');
    await tunggu(400);
    for (const m of data.medians) gores(papan, m);
    expect(screen.getByText('Selesai. 1 goresan meleset.')).toBeTruthy();
    expect(sesi.library.status('あ')).toMatchObject({ practiced: 1, bestRecall: 1 });
    expect(sesi.efek.diputar).toEqual(['correct']);
  });

  it('日: dari ingatan dengan goresan benar tanpa salah, tercatat dikuasai', async () => {
    pasangUkuranKisi();
    const sesi = sesiUji();
    sesi.progress.setLanguage('japanese');
    const data = (await sesi.goresanJepang()).strokes('日')!;
    await bukaAlamat(sesi, alamatTulis('日'));
    await waitFor(() => screen.getByRole('img', { name: 'Papan menulis 日' }), { timeout: 3000 });
    ketuk(screen.getByRole('button', { name: 'Tulis dari ingatan' }));
    const papan = screen.getByRole('img', { name: 'Papan menulis 日' });
    for (const m of data.medians) gores(papan, m);
    expect(screen.getByText('Tepat semua.')).toBeTruthy();
    expect(sesi.library.dikuasai('日')).toBe(true);
  });

  it('aksara Jepang tanpa data diberi keterangan, bukan halaman kosong', async () => {
    const sesi = sesiUji();
    sesi.progress.setLanguage('japanese');
    const { akar } = await bukaAlamat(sesi, alamatTulis('龍'));
    await waitFor(() => expect(akar.textContent).toContain('belum punya data goresan'), { timeout: 3000 });
  });
});
