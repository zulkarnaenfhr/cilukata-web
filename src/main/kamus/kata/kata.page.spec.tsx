// Tes halaman detail kata (K10): arti, suara, bacaan lain, aksara penyusun, contoh kalimat, dan kata yang tidak ada.
import { bukaAlamat, ketuk, tutupSemua } from '@base/helper/testing/main-soal.testing';
import { sesiUji } from '@base/helper/testing/sesi.testing';
import { alamatKata } from '@base/helper/util/alamat-kamus.util';
import { screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

afterEach(tutupSemua);

/** Membuka detail bacaan paling umum sebuah kata dan menunggu judulnya tampil. */
async function buka(kata: string, sesi = sesiUji()) {
  const e = (await sesi.kamus.bestEntry(kata))!;
  const h = await bukaAlamat(sesi, alamatKata(e));
  await waitFor(() => expect(h.akar.querySelector('.detail__simp')).not.toBeNull(), { timeout: 3000 });
  return { ...h, sesi, entri: e };
}

describe('detail kata', () => {
  it('menampilkan tulisan, pinyin, arti dua bahasa, aksara penyusun, dan contoh kalimat', async () => {
    const { akar, sesi } = await buka('喜欢');
    expect(akar.querySelector('h1')!.textContent).toBe('喜欢');
    expect(document.title).toBe('喜欢 - Cilukata');
    expect(akar.querySelector('.detail__py')!.textContent).toBe('xǐ huan');
    expect(screen.getByText('Bahasa Indonesia')).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'Karakter' })).toBeTruthy();
    expect(akar.querySelectorAll('.baris-huruf')).toHaveLength(2);
    expect(akar.querySelectorAll('.baris-kalimat').length).toBeGreaterThan(0);
    ketuk(screen.getByRole('button', { name: 'Putar audio' }));
    ketuk(screen.getByRole('button', { name: 'Putar pelan' }));
    expect(sesi.suara.catatan.slice(-2)).toEqual(['speak:喜欢', 'pelan:喜欢']);
  });

  it('kata dengan beberapa bacaan memperlihatkan bacaan lain', async () => {
    const { akar } = await buka('了');
    expect(screen.getByRole('heading', { name: 'Bacaan lain' })).toBeTruthy();
    expect(akar.querySelectorAll('.baris-kata').length).toBeGreaterThan(1);
  });

  it('kata yang disembunyikan di Mode Anak, atau id yang salah, memberi keterangan', async () => {
    const sesi = sesiUji();
    sesi.modes.chooseAdult();
    const e = (await sesi.kamus.bestEntry('交媾'))!;
    sesi.modes.chooseKids();
    const { akar } = await bukaAlamat(sesi, alamatKata(e));
    await waitFor(() => expect(akar.querySelector('h1')!.textContent).toBe('Kata ini tidak ada'), { timeout: 3000 });
  });
});
