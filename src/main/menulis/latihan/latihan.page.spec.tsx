// Tes sesi terpandu (K10): lihat, jiplak, dari ingatan untuk tiap aksara, ringkasan, dan tombol tutup.
import { gores, pasangUkuranKisi } from '@base/helper/testing/gores.testing';
import { bukaAlamat, ketuk, klik, tombolBerteks, tutupSemua } from '@base/helper/testing/main-soal.testing';
import { sesiUji, tunggu } from '@base/helper/testing/sesi.testing';
import { alamatLatihan } from '@base/helper/util/alamat-kamus.util';
import { screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

afterEach(async () => { vi.restoreAllMocks(); await tutupSemua(); });

describe('sesi latihan menulis', () => {
  it('tiga tahap per aksara sampai ringkasan; kesalahan dihitung', async () => {
    pasangUkuranKisi();
    const sesi = sesiUji();
    const satu = (await sesi.kamus.strokes('一'))!;
    const orang = (await sesi.kamus.strokes('人'))!;
    const { akar } = await bukaAlamat(sesi, alamatLatihan('一人'));
    await waitFor(() => screen.getByRole('button', { name: 'Saya siap' }), { timeout: 3000 });
    expect(akar.querySelector('nav')).toBeNull();
    for (const [ch, data] of [['一', satu], ['人', orang]] as const) {
      klik(akar, 'Saya siap');
      for (const tombol of ['Lanjut', ch === '一' ? 'Karakter berikutnya' : 'Selesai']) {
        expect(tombolBerteks(akar, tombol)!.disabled).toBe(true);
        const papan = screen.getByRole('img', { name: `Papan menulis ${ch}` });
        if (ch === '一' && tombol === 'Lanjut') gores(papan, [...data.medians[0]!].reverse());
        await tunggu(400);
        for (const m of data.medians) gores(papan, m);
        klik(akar, tombol);
      }
    }
    expect(screen.getByRole('heading', { name: 'Latihan selesai.' })).toBeTruthy();
    expect(screen.getByText('1 goresan meleset. Coba lagi besok, yuk.')).toBeTruthy();
    expect(sesi.library.dikuasai('人')).toBe(true);
    expect(sesi.efek.diputar.at(-1)).toBe('complete');
    expect(sesi.suara.catatan).toContain('auto:人');
    ketuk(screen.getByRole('button', { name: 'Tutup' }));
    await tunggu(20);
    expect(window.location.hash).toBe('#/menulis');
  });

  it('tanpa aksara yang bisa dilatih memberi keterangan', async () => {
    const { akar } = await bukaAlamat(sesiUji(), alamatLatihan('abc'));
    await waitFor(() => expect(akar.textContent).toContain('Tidak ada aksara yang bisa dilatih'), { timeout: 3000 });
  });
});
