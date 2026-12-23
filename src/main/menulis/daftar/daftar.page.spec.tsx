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
    await waitFor(() => expect(akar.textContent).toContain('hanya ada untuk kursus Mandarin dan Jepang'));
  });
});

describe('aksara dipecah per kelompok lima', () => {
  const unitPertama = (akar: HTMLElement) => akar.querySelector<HTMLElement>('.tulis__unit')!;
  const huruf = (akar: HTMLElement) => [...unitPertama(akar).querySelectorAll('.tulis__huruf')].map((a) => a.textContent);

  it('tiap unit hanya menampilkan lima aksara; sisanya dibuka dengan tombol dan bisa ditutup lagi', async () => {
    const { akar } = await buka();
    expect(huruf(akar)).toEqual(['妈', '中', '爸', '怕', '大']);
    expect(unitPertama(akar).textContent).toContain('Kelompok 1 dari 7');
    const tombol = unitPertama(akar).querySelector<HTMLButtonElement>('.tulis__semua')!;
    expect([tombol.textContent, tombol.getAttribute('aria-expanded')]).toEqual(['Lihat semua 31 huruf', 'false']);
    ketuk(tombol);
    await tunggu();
    expect(huruf(akar)).toHaveLength(31);
    expect([tombol.textContent, tombol.getAttribute('aria-expanded')]).toEqual(['Tampilkan lima saja', 'true']);
    ketuk(tombol);
    await tunggu();
    expect(huruf(akar)).toHaveLength(5);
  });

  it('pindah ke kelompok berikutnya setelah lima pertama dikuasai, dan tombol main melatih lima itu', async () => {
    const sesi = sesiUji();
    for (const c of ['妈', '中', '爸', '怕', '大']) sesi.library.recordWriting(c, 'ingatan', 0);
    const { akar } = await buka(sesi);
    expect(huruf(akar)).toEqual(['他', '哥', '看', '菜', '词']);
    expect(unitPertama(akar).textContent).toContain('Kelompok 2 dari 7');
    ketuk(unitPertama(akar).querySelector('.tulis__main'));
    await tunggu(20);
    expect(window.location.hash).toBe(`#/menulis/latihan/${encodeURIComponent('他哥看菜词')}`);
  });
});

describe('tab Menulis untuk bahasa Jepang', () => {
  it('tampil di Jepang: judul kana dan kanji, daftar kana dan kanji per unit, dan tautan latihan', async () => {
    const sesi = sesiUji();
    sesi.progress.setLanguage('japanese');
    const { akar } = await bukaAlamat(sesi, '/menulis');
    await waitFor(() => expect(akar.querySelector('.tulis__unit')).not.toBeNull(), { timeout: 4000 });
    expect(screen.getByRole('link', { name: 'Menulis' }).getAttribute('aria-current')).toBe('page');
    expect(screen.getByRole('heading', { name: 'Latihan menulis kana dan kanji' })).toBeTruthy();
    expect(screen.getByRole('link', { name: 'あ, Belum' }).getAttribute('href')).toBe(`#/menulis/huruf/${encodeURIComponent('あ')}`);
    expect(screen.getByRole('link', { name: '日, Belum' })).toBeTruthy();
    expect(screen.getByRole('textbox', { name: 'Kana atau kanji yang mau dilatih' })).toBeTruthy();
    expect(akar.querySelectorAll('.tulis__unit').length).toBeGreaterThan(20);
  });

  // Placeholder harus muat di kolom 320 px (kolom isian sekitar 157 px setelah padding, huruf 18 px): dipotong bila terlalu panjang.
  it('placeholder kolom latihan bebas pendek supaya tidak terpotong di layar 320 px', async () => {
    const sesi = sesiUji();
    sesi.progress.setLanguage('japanese');
    await bukaAlamat(sesi, '/menulis');
    await waitFor(() => expect(document.querySelector('.tulis__unit')).not.toBeNull(), { timeout: 4000 });
    const jepang = screen.getByRole('textbox', { name: 'Kana atau kanji yang mau dilatih' }).getAttribute('placeholder') ?? '';
    expect(jepang).toBe('Kana atau kanji');
    expect([...jepang].length).toBeLessThanOrEqual(16);
  });

  it('tab Menulis Mandarin: placeholder pendek, dengan contoh Hanzi', async () => {
    await buka();
    const mandarin = screen.getByRole('textbox', { name: 'Hanzi yang mau dilatih' }).getAttribute('placeholder') ?? '';
    expect(mandarin).toBe('Hanzi, mis. 爱');
    expect([...mandarin].length).toBeLessThanOrEqual(16);
  });

  it('latihan bebas menerima kana dan kanji yang punya data; huruf Mandarin atau tanpa data ditolak', async () => {
    const sesi = sesiUji();
    sesi.progress.setLanguage('japanese');
    await bukaAlamat(sesi, '/menulis');
    await waitFor(() => expect(document.querySelector('.tulis__unit')).not.toBeNull(), { timeout: 4000 });
    const isian = screen.getByRole('textbox', { name: 'Kana atau kanji yang mau dilatih' });
    fireEvent.change(isian, { target: { value: '龍' } });
    fireEvent.click(screen.getByRole('button', { name: 'Latih' }));
    expect(screen.getByText('Huruf itu belum bisa dilatih. Coba huruf lain.')).toBeTruthy();
    fireEvent.change(isian, { target: { value: 'あ' } });
    fireEvent.click(screen.getByRole('button', { name: 'Latih' }));
    await waitFor(() => expect(screen.getByRole('img', { name: 'Urutan goresan あ, 3 goresan' })).toBeTruthy(), { timeout: 4000 });
    await tunggu();
  });
});

