// Tes tata letak dan kerangka (T10, K9): aturan CSS yang menjaga layar 360 px sampai lebar,
// serta pemasangan aplikasi (router + sesi + materi nyata) di jsdom.
import { tunggu, sesiUji } from '@base/helper/testing/sesi.testing';
import { cssMedia, cssSemua } from '@base/helper/testing/css.testing';
import { act, cleanup, render } from '@testing-library/react';
import fs from 'node:fs';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { App } from './app.component';
import { bukaAlamat, tutupSemua } from '@base/helper/testing/main-soal.testing';
import { MemoryStorage } from '@base/security/storage.service';

const css = cssSemua();
const html = fs.readFileSync(path.join(process.cwd(), 'index.html'), 'utf8');
/** Aturan untuk layar pendek (ponsel dimiringkan). */
const pendek = cssMedia(css, '(max-height: 500px)');

describe('aturan tata letak (CSS)', () => {
  it('halaman mengatur viewport untuk layar kecil dan notch', () => {
    expect(html).toContain('width=device-width');
    expect(html).toContain('viewport-fit=cover');
    expect(html).toContain('lang="id"');
  });

  it('teks panjang turun baris (tidak terpotong) dan elemen dihitung termasuk garis tepi', () => {
    expect(css).toMatch(/overflow-wrap:\s*anywhere/);
    expect(css).toMatch(/box-sizing:\s*border-box/);
  });

  it('isi dibatasi 700 px di tengah, dan ada tata letak dua kolom di layar lebar (900 px)', () => {
    expect(css).toMatch(/\.layar\s*\{[^}]*max-width:\s*700px/);
    expect(css).toMatch(/@media \(min-width: 900px\)/);
    expect(css).toMatch(/\.peta__kolom\s*\{[^}]*width:\s*460px/);
  });

  it('tombol dan sasaran ketuk minimal 44 px', () => {
    expect(css).toMatch(/\.btn\s*\{[^}]*min-height:\s*52px/);
    expect(css).toMatch(/\.pel__tutup\s*\{[^}]*width:\s*44px;\s*height:\s*44px/);
    expect(css).toMatch(/\.alih\s*\{[^}]*min-height:\s*44px/);
  });

  it('ponsel miring: statistik dan banner ikut tergulir, bilah Main satu baris, navigasi diringkas', () => {
    expect(pendek).toMatch(/\.peta__kolom\s*\{[^}]*overflow-y:\s*auto/);
    expect(pendek).toMatch(/\.peta__gulir\s*\{[^}]*overflow:\s*visible/);
    expect(pendek).toMatch(/\.peta__bawah\s*\{[^}]*position:\s*sticky/);
    expect(pendek).toMatch(/\.main-bar\s*\{[^}]*flex-direction:\s*row/);
    expect(pendek).toMatch(/\.navigasi__butir\s*\{[^}]*flex-direction:\s*row;[^}]*height:\s*44px/);
    expect(pendek).toMatch(/--tinggi-isi:\s*calc\(100dvh - 46px/);
  });

  it('judul pelajaran panjang tidak mendorong tombol bilah Main keluar layar', () => {
    expect(css).toMatch(/\.main-bar__main\s*\{[^}]*min-width:\s*0/);
    expect(css).toMatch(/\.main-bar__main small\s*\{[^}]*overflow:\s*hidden/);
  });

  it('ponsel miring: lekukan layar (kiri-kanan) tidak menutupi Video Call, peta, dan navigasi', () => {
    for (const aturan of ['\\.layar\\.pelajaran-layar\\.telepon', '\\.peta', '\\.navigasi']) {
      for (const sisi of ['left', 'right']) {
        expect(css, `${aturan} ${sisi}`).toMatch(new RegExp(`(^|\\n)\\s*${aturan} \\{[^}]*safe-area-inset-${sisi}`));
      }
    }
  });

  it('ponsel miring: panel umpan dua kolom dan bilah bawah soal dirapatkan', () => {
    expect(pendek).toMatch(/\.umpan\s*\{[^}]*display:\s*grid;[^}]*grid-template-columns:\s*minmax\(0, 1fr\) auto/);
    expect(pendek).toMatch(/\.umpan > \.btn\s*\{[^}]*grid-column:\s*2/);
    expect(pendek).toMatch(/\.layar\.pelajaran-layar:not\(\.telepon\) > \.pel__bawah\s*\{[^}]*flex-direction:\s*row/);
  });

  it('papan tulis mengikuti tinggi layar, dan di ponsel miring berada di samping keterangannya', () => {
    expect(css).toMatch(/\.latih__papan \.kisi\s*\{[^}]*width:\s*min\(300px,[^;]*100dvh/);
    const miring = cssMedia(css, '(orientation: landscape) and (max-height: 500px)');
    expect(miring).toMatch(/\.latih__papan \.kisi\s*\{[^}]*width:\s*min\(300px,[^;]*100dvh/);
    expect(miring).toMatch(/\.bertab \.latih\s*\{[^}]*display:\s*grid/);
    expect(miring).toMatch(/\.layar\.latihan\s*\{[^}]*display:\s*grid/);
  });

  it('fokus papan tombol terlihat dan gerakan dikurangi bila diminta', () => {
    expect(css).toMatch(/:focus-visible\s*\{[^}]*outline:\s*3px/);
    expect(css).toContain('prefers-reduced-motion: reduce');
  });
});

describe('pemasangan aplikasi', () => {
  afterEach(async () => { cleanup(); window.location.hash = ''; await tunggu(5); });

  it('alamat kosong membuka peta setelah materi dimuat', async () => {
    let hasil!: ReturnType<typeof render>;
    await act(async () => { hasil = render(<App sesi={sesiUji()} win={window} />); });
    await tunggu(20);
    expect(hasil.container.querySelector('h1')).not.toBeNull();
    expect(window.location.hash).toBe('#/peta');
  });
});

describe('tab lain mengganti mode atau bahasa', () => {
  afterEach(async () => { await tutupSemua(); });

  /** Tab yang tampil (`a`) dan tab lain (`b`) di atas satu penyimpanan, keduanya Mode Dewasa. */
  const duaTab = () => {
    const storage = new MemoryStorage();
    const a = sesiUji({ storage });
    a.modes.chooseAdult();
    return { a, b: sesiUji({ storage }) };
  };
  /** Perubahan dari tab lain sampai ke tab ini (di browser lewat peristiwa `storage`). */
  const sampai = async (sesi: ReturnType<typeof sesiUji>): Promise<void> => {
    await act(async () => { sesi.segarkan(); });
    await tunggu(30);
  };

  it('Mode Anak langsung berlaku: Obrolan bebas hilang tanpa muat ulang', async () => {
    const { a, b } = duaTab();
    const { akar } = await bukaAlamat(a, '/panggilan');
    expect(akar.textContent).toContain('Obrolan bebas');
    b.modes.chooseKids();
    await sampai(a);
    expect(akar.textContent).not.toContain('Obrolan bebas');
  });

  it('layar yang tidak boleh di Mode Anak ditutup', async () => {
    const { a, b } = duaTab();
    const { akar } = await bukaAlamat(a, '/panggilan/panda/free');
    expect(akar.querySelector('.telepon__dering')).not.toBeNull();
    b.modes.chooseKids();
    await sampai(a);
    expect(akar.querySelector('.telepon__dering')).toBeNull();
    expect(akar.querySelector('h1')!.textContent).toBe('Panggilan tidak ketemu');
  });

  it('bahasa yang diganti di tab lain memuat ulang isi halaman', async () => {
    const { a, b } = duaTab();
    const { akar } = await bukaAlamat(a, '/profil');
    b.progress.setLanguage('english');
    await sampai(a);
    expect(akar.querySelector('.profil__tingkat')?.textContent).toContain('Pelajar Inggris');
  });
});

describe('pemakaian pertama: pilih mode', () => {
  afterEach(async () => { await tutupSemua(); });
  const baru = () => sesiUji({ pengunjungBaru: true });
  const pilihan = (akar: HTMLElement, awal: string): HTMLButtonElement =>
    [...akar.querySelectorAll('button')].find((b) => b.textContent?.startsWith(awal))!;

  it('bertanya "Mau belajar gimana?" dan tidak bisa dilewati lewat alamat', async () => {
    const sesi = baru();
    const { akar } = await bukaAlamat(sesi, '/profil');
    expect(akar.querySelector('h1')!.textContent).toBe('Mau belajar gimana?');
    expect(akar.querySelectorAll('.pilih-mode__kartu')).toHaveLength(2);
    await act(async () => { window.location.hash = '#/kamus'; });
    await tunggu(20);
    expect(akar.querySelector('h1')!.textContent).toBe('Mau belajar gimana?');
    expect(sesi.modes.hasChosen).toBe(false);
  });

  it.each([['Tanpa mikrofon', 'anak'], ['Dengan mikrofon', 'dewasa']])('memilih %s menyimpan mode lalu membuka aplikasi', async (awal, mode) => {
    const sesi = baru();
    const { akar } = await bukaAlamat(sesi, '/peta');
    await act(async () => { pilihan(akar, awal).click(); });
    await tunggu(30);
    expect(sesi.modes.mode).toBe(mode);
    expect(akar.querySelector('[data-pelajaran]')).not.toBeNull();
  });

  it('pilihan yang menyebut mikrofon ada di kartu Dewasa sebelum dipilih', async () => {
    const { akar } = await bukaAlamat(baru(), '/peta');
    expect(pilihan(akar, 'Dengan mikrofon').textContent).toContain('dikirim ke server browser');
  });
});
