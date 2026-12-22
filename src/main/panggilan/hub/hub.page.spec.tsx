// Tes tab Video Call (T30): daftar teman bicara dan topik menurut mode dan bahasa, kunci topik, dan pilihan babak cerita.
// Dijalankan lewat aplikasi lengkap (router + sesi + data nyata).
import { afterEach, describe, expect, it } from 'vitest';
import { bukaAlamat, ketuk, klik, tombolBerteks, tutupSemua } from '@base/helper/testing/main-soal.testing';
import { sesiUji, tunggu } from '@base/helper/testing/sesi.testing';
import { within } from '@testing-library/react';

afterEach(tutupSemua);

/** Baris topik yang judulnya memuat `judul`. */
function baris(akar: HTMLElement, judul: string): HTMLButtonElement {
  const b = [...akar.querySelectorAll<HTMLButtonElement>('.baris-topik')].find((x) => x.querySelector('.baris-topik__judul')?.textContent === judul);
  if (!b) throw new Error(`Topik "${judul}" tidak ada`);
  return b;
}
const judulTopik = (akar: HTMLElement): string[] => [...akar.querySelectorAll('.baris-topik__judul')].map((e) => e.textContent!);

/** Mengetuk lalu menunggu pindah halaman. */
async function ketukTunggu(e: Element | null | undefined): Promise<void> {
  ketuk(e);
  await tunggu(5);
}

describe('Video Call: hub', () => {
  it('Mode Anak: judul ajakan tidak menjanjikan latihan bicara', async () => {
    const sesi = sesiUji();
    sesi.modes.chooseKids();
    const { akar } = await bukaAlamat(sesi, '/panggilan');
    expect(akar.querySelector('.hub__ajakan')?.textContent).toBe('Latihan ngobrol');
  });

  it('Mode Dewasa: judul ajakan tetap latihan bicara', async () => {
    const sesi = sesiUji();
    sesi.modes.chooseAdult();
    const { akar } = await bukaAlamat(sesi, '/panggilan');
    expect(akar.querySelector('.hub__ajakan')?.textContent).toBe('Latihan bicara langsung');
  });

  it('judul tab, navigasi menandai Video Call, dan empat teman bicara Mandarin', async () => {
    const { akar } = await bukaAlamat(sesiUji(), '/panggilan');
    expect(document.title).toBe('Video Call - Cilukata');
    expect(akar.querySelectorAll('h1')).toHaveLength(1);
    expect(document.activeElement).toBe(akar.querySelector('h1'));
    expect(within(akar).getByRole('link', { name: 'Video Call' }).getAttribute('aria-current')).toBe('page');
    expect([...akar.querySelectorAll('.kartu-tokoh__nama')].map((e) => e.textContent)).toEqual(['Wang Ming', 'Li Na', 'Guru Zhang', 'Xiongxiong']);
    expect(akar.querySelector('.kartu-tokoh[aria-pressed="true"]')!.textContent).toContain('Wang Ming');
    expect(akar.textContent).toContain('Tanpa kamera');
  });

  it('Mode Anak: tanpa obrolan bebas, hanya topik pertama terbuka, dan mikrofon dijelaskan tidak dipakai', async () => {
    const { akar } = await bukaAlamat(sesiUji(), '/panggilan');
    expect(akar.textContent).toContain('Latihan skenario');
    expect(akar.textContent).toContain('Mikrofon tidak dipakai di Mode Anak');
    expect(judulTopik(akar)).not.toContain('Obrolan bebas');
    const topik = [...akar.querySelectorAll<HTMLButtonElement>('.baris-topik')];
    expect(topik.length).toBeGreaterThan(5);
    expect(topik[0]!.disabled).toBe(false);
    expect(topik[1]!.disabled).toBe(true);
    expect(topik[1]!.textContent).toContain('Selesaikan panggilan sebelumnya');
  });

  it('Mode Dewasa: obrolan bebas ada, keterangannya jujur, dan tokoh terpilih ikut ke alamat telepon', async () => {
    const sesi = sesiUji();
    sesi.modes.chooseAdult();
    const { akar } = await bukaAlamat(sesi, '/panggilan');
    expect(akar.textContent).toContain('lebih sederhana daripada di iPhone');
    await ketukTunggu([...akar.querySelectorAll('.kartu-tokoh')][1]);
    expect(akar.querySelector('.kartu-tokoh[aria-pressed="true"]')!.textContent).toContain('Li Na');
    await ketukTunggu(baris(akar, 'Obrolan bebas'));
    expect(window.location.hash).toBe('#/panggilan/lina/free');
  });

  it('cerita tanpa babak tersimpan langsung menelepon babak 1', async () => {
    const sesi = sesiUji();
    sesi.progress.finishCall('b1');
    const { akar } = await bukaAlamat(sesi, '/panggilan');
    const b2 = [...akar.querySelectorAll<HTMLButtonElement>('.baris-topik')][1]!;
    await ketukTunggu(b2);
    expect(window.location.hash).toBe('#/panggilan/wangming/b2/1');
  });

  it('cerita dengan babak tersimpan menawarkan lanjut atau mulai dari awal', async () => {
    const sesi = sesiUji();
    sesi.progress.finishCall('b1');
    sesi.progress.finishStoryChapter('b2', 1);
    const { akar } = await bukaAlamat(sesi, '/panggilan');
    const b2 = () => [...akar.querySelectorAll<HTMLButtonElement>('.baris-topik')][1]!;
    expect(b2().textContent).toContain('Lanjut babak 2 dari 5');
    await ketukTunggu(b2());
    const lembar = within(akar).getByRole('dialog', { name: 'Teman Baru' });
    expect(lembar.textContent).toContain('Cerita 5 babak bersama Wang Ming.');
    expect(document.activeElement).toBe(tombolBerteks(lembar, 'Lanjut babak 2'));
    await ketukTunggu(tombolBerteks(lembar, 'Tutup'));
    expect(within(akar).queryByRole('dialog')).toBeNull();
    expect(window.location.hash).toBe('#/panggilan');
    await ketukTunggu(b2());
    klik(akar, 'Mulai dari awal');
    await tunggu(5);
    expect(window.location.hash).toBe('#/panggilan/wangming/b2/1');
    expect(sesi.progress.storyChapter('b2')).toBe(2);
  });

  it('kursus Inggris: teman bicara Inggris, latihan bercerita berurutan, tanpa tab Menulis', async () => {
    const sesi = sesiUji();
    sesi.progress.setLanguage('english');
    const { akar } = await bukaAlamat(sesi, '/panggilan');
    expect([...akar.querySelectorAll('.kartu-tokoh__nama')].map((e) => e.textContent)).toContain('Emma');
    expect(akar.textContent).toContain('Bercerita · tingkat lanjut');
    expect(akar.textContent).toContain('bahasa Inggris');
    expect(within(akar).queryByRole('link', { name: 'Menulis' })).toBeNull();
    const cerita = [...akar.querySelectorAll<HTMLButtonElement>('.baris-topik')];
    expect(cerita[0]!.disabled).toBe(false);
    expect(cerita[1]!.textContent).toContain('Selesaikan cerita sebelumnya');
  });
});
