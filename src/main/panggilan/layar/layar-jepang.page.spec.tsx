// Tes Video Call bahasa Jepang lewat aplikasi lengkap dengan data nyata: daftar topik tampil (tab Video Call ada),
// satu panggilan lengkap sampai selesai dengan ketik dan pilih contoh, jawaban salah diulang, furigana tampil,
// dan Mode Anak hanya mengetik. Pengenal ucapan diuji di `layar-mikrofon-jepang.page.spec.tsx`.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, screen } from '@testing-library/react';
import { bukaAlamat, klik, majuWaktu, tutupSemua } from '@base/helper/testing/main-soal.testing';
import { sesiUji } from '@base/helper/testing/sesi.testing';
import { tulisanJepang } from '@base/helper/util/furigana.util';
import { panggilanNyata } from '@base/helper/testing/panggilan.testing';
import { LAMA_PIKIR } from './telepon.hook';

beforeEach(() => { vi.useFakeTimers(); });
afterEach(async () => { vi.useRealTimers(); await tutupSemua(); });

type Sesi = ReturnType<typeof sesiUji>;

/** Sesi berbahasa Jepang dengan mode yang dipilih (dewasa: mikrofon boleh; anak: hanya mengetik). */
function sesiJepang(mode: 'dewasa' | 'anak' = 'dewasa'): Sesi {
  const sesi = sesiUji();
  sesi.suara.suara.add('ja-JP');
  sesi.setLanguage('japanese');
  if (mode === 'dewasa') sesi.modes.chooseAdult();
  else sesi.modes.chooseKids();
  return sesi;
}

/** Membuka telepon dan melewati nada dering serta kalimat pertama tokoh. */
async function telepon(sesi: Sesi, alamat: string): Promise<HTMLElement> {
  const { akar } = await bukaAlamat(sesi, alamat);
  majuWaktu(1800);
  act(() => { sesi.suara.selesaiBicara(); });
  return akar;
}

/** Kalimat tokoh yang sedang tampil, hanya tulisannya (tanpa bacaan ruby). */
const tulisan = (akar: HTMLElement): string => {
  const hz = akar.querySelector('.telepon__hz')!.cloneNode(true) as HTMLElement;
  hz.querySelectorAll('rt').forEach((rt) => rt.remove());
  return hz.textContent ?? '';
};

/** Mengetik jawaban lalu mengirimnya. */
function ketikJawaban(akar: HTMLElement, teks: string): void {
  if (!akar.querySelector('.telepon__kolom')) klik(akar, 'Ketik');
  fireEvent.change(akar.querySelector('.telepon__kolom')!, { target: { value: teks } });
  fireEvent.submit(akar.querySelector('.telepon__form')!);
  majuWaktu(LAMA_PIKIR);
}

/** Menjawab dengan contoh (tombol Bantuan lalu Pakai) dan melewati ucapan tokoh berikutnya. */
function pakaiContoh(sesi: Sesi, akar: HTMLElement): void {
  if (!akar.querySelector('.telepon__contoh')) klik(akar, 'Bantuan');
  klik(akar.querySelector('.telepon__contoh')!, 'Pakai');
  majuWaktu(LAMA_PIKIR);
  act(() => { sesi.suara.selesaiBicara(); });
}

/** Panggilan selesai: layar ringkasan tampil. */
const selesai = (akar: HTMLElement): boolean => akar.textContent!.includes('Panggilan selesai');

describe('Video Call Jepang: daftar topik', () => {
  it('tab Video Call tampil dan daftar topik Jepang bisa dibuka tanpa tulisan "belum ada"', async () => {
    const sesi = sesiJepang();
    const { akar } = await bukaAlamat(sesi, '/panggilan');
    expect(screen.getByRole('link', { name: 'Video Call' })).toBeTruthy();
    expect(akar.textContent).not.toContain('belum ada');
    for (const judul of ['Perkenalan', 'Di toko', 'Sekolah dan jam', 'Keluarga dan hobi']) expect(akar.textContent).toContain(judul);
    expect(akar.textContent).toContain('Dengarkan tokohnya, lalu jawab dalam bahasa Jepang.');
    expect(akar.textContent).toContain('結衣');
    expect(akar.textContent).not.toContain('Obrolan bebas');
  });

  it('topik pertama terbuka; topik berikutnya terkunci sampai yang sebelumnya selesai', async () => {
    const sesi = sesiJepang();
    const { akar } = await bukaAlamat(sesi, '/panggilan');
    const baris = (judul: string) => [...akar.querySelectorAll('li')].find((li) => li.textContent!.includes(judul))!;
    expect(baris('Perkenalan').textContent).not.toContain('Selesaikan panggilan sebelumnya');
    expect(baris('Di toko').textContent).toContain('Selesaikan panggilan sebelumnya');
  });
});

describe('Video Call Jepang: satu panggilan lengkap', () => {
  it('ketik jawaban benar dan pilih contoh sampai panggilan selesai; furigana dan romaji tampil', async () => {
    const sesi = sesiJepang();
    const akar = await telepon(sesi, '/panggilan/yui/ja-perkenalan');
    expect(akar.querySelector('.telepon__hz ruby rt')!.textContent).toBe('ねが');
    expect(tulisan(akar)).toBe('はじめまして。よろしくお願いします。');
    expect(akar.querySelector('.telepon__py')!.textContent).toBe('Hajimemashite. Yoroshiku onegaishimasu.');

    // Giliran pertama: ketik jawaban benar dengan kanji.
    ketikJawaban(akar, 'はじめまして。わたしはアンディです。');
    expect(akar.querySelector('.telepon__koreksi')).toBeNull();
    act(() => { sesi.suara.selesaiBicara(); });
    expect(tulisan(akar)).toBe('あなたはどこの国の人ですか？');

    // Giliran berikutnya: ketik dalam romaji (diterima), lalu pilih contoh untuk sisanya.
    ketikJawaban(akar, 'Watashi wa Indonesia-jin desu.');
    act(() => { sesi.suara.selesaiBicara(); });
    expect(tulisan(akar)).toBe('何歳ですか？');
    pakaiContoh(sesi, akar);
    act(() => { sesi.suara.selesaiBicara(); });
    expect(tulisan(akar)).toBe('あなたは学生ですか？');
    pakaiContoh(sesi, akar);
    act(() => { sesi.suara.selesaiBicara(); });

    // Panggilan berakhir sendiri setelah pamit; ringkasan tampil dan topik ditandai selesai.
    expect(selesai(akar)).toBe(true);
    expect(sesi.progress.callDone('ja-perkenalan')).toBe(true);
  });

  it('jawaban yang jelas salah diberi tahu dan diminta ulang; contoh yang dipakai tanpa bracket furigana', async () => {
    const sesi = sesiJepang();
    const akar = await telepon(sesi, '/panggilan/yui/ja-perkenalan');
    ketikJawaban(akar, 'はい、わかりました。');
    expect(akar.querySelector('.telepon__koreksi')!.textContent).toContain('Hampir');
    expect(akar.querySelector('.telepon__koreksi')!.textContent).toContain('はじめまして。わたしはアンディです。');
    expect(tulisan(akar)).toBe('うーん、もう一度言ってみてください。');
    act(() => { sesi.suara.selesaiBicara(); });
    // Contoh yang dipakai dikirim sebagai tulisan biasa, tanpa kurung siku.
    klik(akar, 'Bantuan');
    expect(akar.querySelector('.telepon__contoh')!.textContent).toContain('はじめまして。わたしはアンディです。');
    expect(akar.querySelector('.telepon__contoh')!.textContent).not.toContain('[');
    klik(akar.querySelector('.telepon__contoh')!, 'Pakai');
    expect(akar.querySelector('.telepon__jawabanmu')!.textContent).toBe(`Jawabanmu${tulisanJepang('はじめまして。わたしはアンディです。')}`);
  });

  it('contoh jawaban setiap giliran lulus penilai (tombol Pakai selalu diterima)', async () => {
    const sesi = sesiJepang();
    sesi.progress.setFreeMode(true);
    const akar = await telepon(sesi, '/panggilan/kenta/ja-belanja');
    let putaran = 0;
    while (!selesai(akar) && putaran < 20) {
      putaran++;
      pakaiContoh(sesi, akar);
    }
    expect(selesai(akar)).toBe(true);
    expect(akar.querySelector('.telepon__koreksi')).toBeNull();
    expect(sesi.progress.callDone('ja-belanja')).toBe(true);
  });
});

describe('Video Call Jepang: Mode Anak', () => {
  it('tanpa mikrofon, kolom ketik selalu terbuka dan jawaban romaji diterima', async () => {
    const sesi = sesiJepang('anak');
    const akar = await telepon(sesi, '/panggilan/yui/ja-perkenalan');
    expect(akar.querySelector('.tombol-mik')).toBeNull();
    expect(akar.querySelector('.telepon__kolom')).not.toBeNull();
    ketikJawaban(akar, 'hajimemashite, watashi wa andi desu');
    expect(akar.querySelector('.telepon__koreksi')).toBeNull();
    expect(tulisan(akar)).toBe('あなたはどこの国の人ですか？');
  });
});

describe('Video Call Jepang: topik yang sudah selesai membuka berikutnya', () => {
  it('setelah Perkenalan selesai, topik Di toko terbuka', async () => {
    const sesi = sesiJepang();
    expect(panggilanNyata().topikJepang.map((t) => t.id)).toEqual(['ja-perkenalan', 'ja-belanja', 'ja-sekolah', 'ja-keluarga']);
    sesi.progress.finishCall('ja-perkenalan');
    const { akar } = await bukaAlamat(sesi, '/panggilan');
    const baris = [...akar.querySelectorAll('li')].find((li) => li.textContent!.includes('Di toko'))!;
    expect(baris.textContent).not.toContain('Selesaikan panggilan sebelumnya');
  });
});
