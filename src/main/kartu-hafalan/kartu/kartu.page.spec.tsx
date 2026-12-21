// Tes alur kartu hafalan: simpan dari kamus dan materi, ringkasan, ulasan berjadwal, hapus, dan atur ulang.
import { screen, within, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { bukaAlamat, ketuk, klik, sesiKecil, tutupSemua } from '@base/helper/testing/main-soal.testing';
import { sesiUji } from '@base/helper/testing/sesi.testing';

afterEach(tutupSemua);

/** Sesi dengan jam tetap. */
function sesiJam() {
  const sesi = sesiUji();
  sesi.modes.chooseAdult();
  sesi.progress.clock = () => new Date('2026-12-21T03:00:00Z');
  return sesi;
}

describe('Kartu hafalan', () => {
  it('kosong: ajakan menyimpan dan tombol ke kamus', async () => {
    const { akar } = await bukaAlamat(sesiJam(), '/kartu');
    expect(akar.textContent).toContain('Simpan kata dari kamus atau materi pelajaran');
    klik(akar, 'Cari kata');
    await waitFor(() => expect(window.location.hash).toBe('#/kamus'));
  });

  it('simpan dari detail kata, lalu tampil di Kamus dan bisa diulas; "Lupa" kembali ke antrean', async () => {
    const sesi = sesiJam();
    const hao = (await sesi.kamus.readings('好')).find((e) => e.py === 'hǎo')!;
    const { akar } = await bukaAlamat(sesi, `/kamus/kata/${encodeURIComponent('好')}/${hao.id}`);
    await waitFor(() => expect(akar.querySelector('.detail__simp')).not.toBeNull());
    klik(akar, 'Simpan ke kartu hafalan');
    expect(screen.getByRole('button', { name: 'Tersimpan (ketuk untuk menghapus)' })).toBeTruthy();
    expect(sesi.library.semuaKartu()).toMatchObject([{ word: '好', py: 'hǎo', asal: 'kamus', box: 0 }]);

    const kamus = await bukaAlamat(sesi, '/kamus');
    await waitFor(() => expect(kamus.akar.querySelector('.tautan-kartu')?.textContent).toContain('1 perlu diulas'));

    const hal = await bukaAlamat(sesi, '/kartu');
    expect(hal.akar.textContent).toContain('1 kartu perlu diulas');
    klik(hal.akar, 'Mulai ulasan');
    klik(hal.akar, 'Tampilkan jawaban');
    klik(hal.akar, 'Lupa');
    expect(hal.akar.textContent).toContain('1 tersisa');
    klik(hal.akar, 'Tampilkan jawaban');
    klik(hal.akar, 'Ingat');
    expect(hal.akar.textContent).toContain('2 kartu diulas');
    expect(sesi.library.semuaKartu()[0]).toMatchObject({ box: 1, reviews: 2, lapses: 1 });
    expect(sesi.progress.streak).toBe(1);
    expect(sesi.progress.xp).toBe(0);
    klik(hal.akar, 'Kembali');
    expect(hal.akar.textContent).toContain('0 kartu perlu diulas');
    expect((screen.getByRole('button', { name: 'Mulai ulasan' }) as HTMLButtonElement).disabled).toBe(true);
    expect(hal.akar.textContent).toContain('Level 1');
    ketuk(within(hal.akar).getByRole('button', { name: 'Hapus 好 dari kartu hafalan' }));
    expect(sesi.library.semuaKartu()).toEqual([]);
  });

  it('kata di kartu materi bisa disimpan; kalimat tidak punya tombol simpan', async () => {
    const sesi = sesiKecil([{ type: 'info', title: 'Materi', key: 'zh:1', examples: [{ hz: '人', py: 'rén', id: 'orang' }, { hz: '你好！', py: 'nǐ hǎo', id: 'halo' }] }]);
    const { akar } = await bukaAlamat(sesi, '/pelajaran/t-1');
    expect(akar.querySelectorAll('.contoh__simpan')).toHaveLength(1);
    ketuk(screen.getByRole('button', { name: 'Simpan 人 ke kartu hafalan' }));
    expect(screen.getByRole('button', { name: 'Hapus 人 dari kartu hafalan' })).toBeTruthy();
    expect(sesi.library.semuaKartu()).toMatchObject([{ word: '人', meaning: 'orang', asal: 'materi' }]);
  });
});
