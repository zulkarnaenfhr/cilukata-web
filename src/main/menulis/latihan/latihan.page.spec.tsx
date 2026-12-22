// Tes sesi terpandu (K10): lihat, jiplak, dari ingatan untuk tiap aksara, ringkasan, dan tombol tutup.
import { gores, pasangUkuranKisi } from '@base/helper/testing/gores.testing';
import { bukaAlamat, ketuk, klik, tombolBerteks, tutupSemua } from '@base/helper/testing/main-soal.testing';
import { sesiUji, tunggu } from '@base/helper/testing/sesi.testing';
import { alamatLatihan } from '@base/helper/util/alamat-kamus.util';
import { fireEvent, screen, waitFor } from '@testing-library/react';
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

  it('latihan bebas memberi tahu huruf yang dilewati karena tidak punya data goresan', async () => {
    const sesi = sesiUji();
    sesi.progress.setLanguage('japanese');
    const { akar } = await bukaAlamat(sesi, '/menulis');
    await waitFor(() => expect(document.querySelector('.tulis__unit')).not.toBeNull(), { timeout: 4000 });
    fireEvent.change(screen.getByRole('textbox', { name: 'Kana atau kanji yang mau dilatih' }), { target: { value: 'コーヒー、々ぁ' } });
    fireEvent.click(screen.getByRole('button', { name: 'Latih' }));
    await waitFor(() => screen.getByRole('button', { name: 'Saya siap' }), { timeout: 4000 });
    expect(screen.getByText('Dilewati, belum bisa dilatih di sini: ー 々 ぁ')).toBeTruthy();
    expect(akar.querySelector('.latih__jumlah')!.textContent).toBe('1/2');
  });

  it('tanpa huruf yang dilewati tidak ada pemberitahuan', async () => {
    const { akar } = await bukaAlamat(sesiUji(), alamatLatihan('一, 人!'));
    await waitFor(() => screen.getByRole('button', { name: 'Saya siap' }), { timeout: 3000 });
    expect(akar.textContent).not.toContain('Dilewati');
  });
});
