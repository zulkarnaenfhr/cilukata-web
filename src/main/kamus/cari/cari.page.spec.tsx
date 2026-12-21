// Tes halaman Kamus (K10): mencari, keadaan kosong dan gagal, Mode Anak, kata kunci diingat, dan kamus Inggris.
// Lewat aplikasi lengkap dengan potongan kamus nyata.
import { bukaAlamat, ketuk, tutupSemua } from '@base/helper/testing/main-soal.testing';
import { sesiUji } from '@base/helper/testing/sesi.testing';
import { kamusNyata } from '@base/helper/testing/kamus.testing';
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

afterEach(tutupSemua);

/** Mengetik di kotak pencarian. */
const ketik = (teks: string): void => { fireEvent.change(screen.getByRole('searchbox'), { target: { value: teks } }); };
/** Menunggu daftar hasil yang memuat tulisan `simp`. */
const hasil = async (simp: string): Promise<HTMLElement> => waitFor(() => {
  const daftar = screen.getByRole('list', { name: 'Hasil pencarian' });
  within(daftar).getAllByText(simp, { selector: '.baris-kata__simp' });
  return daftar;
}, { timeout: 3000 });

describe('Kamus Mandarin', () => {
  it('halaman awal berisi tips dan sumber data; judul tab dan navigasi menandai Kamus', async () => {
    const { akar } = await bukaAlamat(sesiUji(), '/kamus');
    expect(document.title).toBe('Kamus - Cilukata');
    expect(akar.querySelector('h1')!.textContent).toBe('Kamus');
    expect(screen.getByRole('link', { name: 'Kamus' }).getAttribute('aria-current')).toBe('page');
    expect(screen.getByText('Tips mencari')).toBeTruthy();
    expect(screen.getByText(/CC-CEDICT/)).toBeTruthy();
  });

  it('mencari dengan pinyin lalu membuka detail kata, dan kata kunci masih ada saat kembali', async () => {
    const sesi = sesiUji();
    await bukaAlamat(sesi, '/kamus');
    ketik('xuesheng');
    const daftar = await hasil('学生');
    const tautan = within(daftar).getAllByRole('link')[0]!;
    expect(tautan.getAttribute('href')).toContain('#/kamus/kata/');
    await bukaAlamat(sesi, '/kamus');
    expect((screen.getByRole('searchbox') as HTMLInputElement).value).toBe('xuesheng');
  });

  it('tanpa hasil menawarkan mencari kata lain', async () => {
    await bukaAlamat(sesiUji(), '/kamus');
    ketik('qqqqzzzz');
    await waitFor(() => expect(screen.getByText('Belum ketemu. Coba ejaan lain.')).toBeTruthy(), { timeout: 3000 });
    ketuk(screen.getByRole('button', { name: 'Cari kata lain' }));
    expect((screen.getByRole('searchbox') as HTMLInputElement).value).toBe('');
  });

  it('gagal memuat memberi keterangan dan bisa dicoba lagi', async () => {
    let putus = true;
    const sesi = sesiUji({ fetcher: (url) => (putus ? Promise.reject(new Error('putus')) : kamusNyata(url)) });
    await bukaAlamat(sesi, '/kamus');
    ketik('谢谢');
    await waitFor(() => expect(screen.getByRole('alert').textContent).toContain('Kamus belum bisa dimuat'), { timeout: 3000 });
    putus = false;
    ketuk(screen.getByRole('button', { name: 'Coba lagi' }));
    await hasil('谢谢');
  });

  it('Mode Anak (bawaan) tidak menampilkan kata yang disembunyikan; Mode Dewasa menampilkannya', async () => {
    const sesi = sesiUji();
    await bukaAlamat(sesi, '/kamus');
    ketik('交媾');
    await waitFor(() => expect(screen.queryByText('Mencari...')).toBeNull(), { timeout: 3000 });
    expect(screen.queryByText('交媾', { selector: '.baris-kata__simp' })).toBeNull();
    sesi.modes.chooseAdult();
    await bukaAlamat(sesi, '/kamus');
    await hasil('交媾');
  });
});

describe('Kamus Inggris', () => {
  it('daftar kosakata materi bisa dicari dan dibacakan; tidak ada tab Menulis', async () => {
    const sesi = sesiUji();
    sesi.setLanguage('english');
    await bukaAlamat(sesi, '/kamus');
    await waitFor(() => screen.getByRole('list', { name: 'Hasil pencarian' }), { timeout: 3000 });
    expect(document.querySelector('h1')!.textContent).toBe('Kamus Inggris');
    expect(screen.queryByRole('link', { name: 'Menulis' })).toBeNull();
    const semua = screen.getAllByRole('button', { name: 'Putar audio' }).length;
    ketik('hello');
    const sesudah = screen.getAllByRole('button', { name: 'Putar audio' });
    expect(sesudah.length).toBeLessThan(semua);
    ketuk(sesudah[0]);
    expect(sesi.suara.catatan.at(-1)).toMatch(/^speak:.*[Hh]ello/);
  });
});
