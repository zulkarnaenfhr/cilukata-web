// Pemeriksaan aksesibilitas dasar untuk semua halaman (T18, K9): satu judul utama, satu area utama, nama untuk setiap
// kendali, label untuk setiap isian, id unik, tanpa urutan Tab buatan, bahasa halaman, dan zoom tidak dikunci.
// Bukan pengganti uji dengan pembaca layar (ada di daftar periksa browser nyata), tetapi menangkap kesalahan umum lebih awal.
import fs from 'node:fs';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { bukaAlamat, tutupSemua } from '@base/helper/testing/main-soal.testing';
import { sesiUji } from '@base/helper/testing/sesi.testing';
import { waitFor } from '@testing-library/react';

afterEach(tutupSemua);

/** Nama aksesibel sederhana sebuah elemen: aria-label, aria-labelledby, label isian, teks, atau title. */
function nama(e: Element, akar: Document): string {
  const label = e.getAttribute('aria-label');
  if (label?.trim()) return label.trim();
  const oleh = e.getAttribute('aria-labelledby');
  if (oleh) {
    const teks = oleh.split(/\s+/).map((id) => akar.getElementById(id)?.textContent ?? '').join(' ').trim();
    if (teks) return teks;
  }
  const id = e.getAttribute('id');
  const untukIni = id ? akar.querySelector(`label[for="${id}"]`) : null;
  if (untukIni?.textContent?.trim()) return untukIni.textContent.trim();
  const pembungkus = e.closest('label');
  if (pembungkus?.textContent?.trim()) return pembungkus.textContent.trim();
  const isi = e.textContent?.trim();
  if (isi) return isi;
  return e.getAttribute('title')?.trim() ?? '';
}

/** Semua halaman yang diperiksa: alamat, dan apakah ada satu `main`. */
async function alamatUji(): Promise<{ alamat: string; sesi: ReturnType<typeof sesiUji> }[]> {
  const sesi = sesiUji();
  sesi.modes.chooseAdult();
  const kursus = await sesi.course();
  const unitBerpanduan = kursus.sections.flatMap((b) => b.units).find((u) => u.guide && u.guide.length > 0)!;
  const pertama = kursus.sections[0]!.units[0]!.lessons[0]!;
  // Sesi dengan data belajar, supaya halaman fase 2 tampil berisi (bukan hanya keadaan kosong).
  const berisi = sesiUji();
  const materi = await berisi.course();
  const unit = materi.sections[0]!.units[0]!;
  for (const l of unit.lessons) berisi.progress.finish(l, 10);
  berisi.progress.noteAnswer(unit.lessons[0]!.exercises.find((e) => e.type === 'choice')!.key!, false);
  berisi.library.toggleSave({ word: '人', py: 'rén', meaning: 'orang', asal: 'materi' });
  return [
    { alamat: '/peta', sesi },
    { alamat: '/profil', sesi },
    { alamat: '/kamus', sesi },
    { alamat: '/kamus/huruf/%E5%A5%BD', sesi },
    { alamat: '/menulis', sesi },
    { alamat: '/menulis/huruf/%E5%A5%BD', sesi },
    { alamat: '/menulis/latihan/%E5%A5%BD', sesi },
    { alamat: `/panduan/${unitBerpanduan.id}`, sesi },
    { alamat: `/pelajaran/${pertama.id}`, sesi },
    { alamat: '/kartu', sesi },
    { alamat: '/kartu', sesi: berisi },
    { alamat: '/buku', sesi },
    { alamat: '/buku', sesi: berisi },
    { alamat: `/ujian/${unit.id}`, sesi: berisi },
    { alamat: '/tes-penempatan', sesi },
    { alamat: '/ulangan', sesi: berisi },
    { alamat: '/peta', sesi: berisi },
    { alamat: '/panggilan', sesi },
    { alamat: '/panggilan/lina/free', sesi },
    { alamat: '/panggilan/lina/tidak-ada', sesi },
    { alamat: '/tidak-ada-halaman-ini', sesi },
  ];
}

describe('aksesibilitas dasar semua halaman', () => {
  it('tiap halaman: satu h1, satu main, kendali bernama, isian berlabel, id unik, tanpa tabindex positif, tanpa gambar tanpa alt', async () => {
    const masalah: string[] = [];
    for (const { alamat, sesi } of await alamatUji()) {
      const { akar } = await bukaAlamat(sesi, alamat);
      // Halaman kamus dan menulis mengambil potongan data dulu.
      await waitFor(() => expect(akar.querySelector('h1')).not.toBeNull(), { timeout: 4000 });
      const tambah = (m: string): void => { masalah.push(`${alamat}: ${m}`); };
      if (akar.querySelectorAll('h1').length !== 1) tambah(`jumlah h1 = ${akar.querySelectorAll('h1').length}`);
      if (akar.querySelectorAll('main').length !== 1) tambah(`jumlah main = ${akar.querySelectorAll('main').length}`);
      for (const e of akar.querySelectorAll('button, a[href], [role="button"], [role="switch"], [role="radio"], [role="tab"]')) {
        if (!nama(e, document)) tambah(`kendali tanpa nama: ${e.outerHTML.slice(0, 90)}`);
      }
      for (const e of akar.querySelectorAll('input:not([type="hidden"]), select, textarea')) {
        if (!nama(e, document)) tambah(`isian tanpa label: ${e.outerHTML.slice(0, 90)}`);
      }
      for (const e of akar.querySelectorAll('img')) if (!e.hasAttribute('alt')) tambah('gambar tanpa alt');
      for (const e of akar.querySelectorAll('[tabindex]')) if (Number(e.getAttribute('tabindex')) > 0) tambah('tabindex positif');
      const id = [...akar.querySelectorAll('[id]')].map((e) => e.id);
      const ganda = id.filter((x, i) => id.indexOf(x) !== i);
      if (ganda.length) tambah(`id ganda: ${[...new Set(ganda)].join(', ')}`);
      // Setiap bagian bergaris judul (h2) di halaman besar harus bisa dinavigasi: tidak ada loncatan dari h1 ke h3.
      const tingkat = [...akar.querySelectorAll('h1, h2, h3, h4')].map((h) => Number(h.tagName[1]));
      tingkat.forEach((t, i) => { if (i > 0 && t > tingkat[i - 1]! + 1) tambah(`loncatan judul h${tingkat[i - 1]} ke h${t}`); });
    }
    expect(masalah).toEqual([]);
  });

  it('daftar peta: semua kartu pelajaran adalah tombol bernama lengkap dengan statusnya', async () => {
    const sesi = sesiUji();
    const unit = (await sesi.course()).sections[0]!.units[0]!;
    const { akar } = await bukaAlamat(sesi, `/unit/${encodeURIComponent(unit.id)}`);
    const kartu = [...akar.querySelectorAll<HTMLElement>('[data-pelajaran]')];
    expect(kartu).toHaveLength(unit.lessons.length);
    expect(kartu.every((k) => /, (selesai|sekarang|terbuka|dilewati|terkunci)/.test(k.getAttribute('aria-label') ?? ''))).toBe(true);
  });

  it('navigasi bawah: dikenali sebagai navigasi bernama, bukan dua tombol lepas', async () => {
    const { akar } = await bukaAlamat(sesiUji(), '/profil');
    const nav = akar.querySelector('nav');
    expect(nav?.getAttribute('aria-label')).toBe('Menu utama');
    expect(nav?.querySelectorAll('a[href^="#/"]')).toHaveLength(5);
    expect(nav?.querySelectorAll('[aria-current="page"]')).toHaveLength(1);
  });
});

describe('index.html', () => {
  const html = fs.readFileSync(path.join(process.cwd(), 'index.html'), 'utf8');

  it('bahasa halaman Indonesia (bawaan) dan zoom tidak dikunci', () => {
    expect(html).toContain('<html lang="id">');
    expect(html).not.toMatch(/user-scalable\s*=\s*(no|0)/);
    expect(html).not.toMatch(/maximum-scale/);
    expect(html).toContain('viewport-fit=cover');
  });
});
