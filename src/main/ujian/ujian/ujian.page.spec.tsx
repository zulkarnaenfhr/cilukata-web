// Tes alur ujian akhir unit: kartu muncul setelah unit selesai, satu kesempatan per soal, hasil, dan nilai terbaik.
import { screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { bukaAlamat, jawab, ketuk, klik, sesiKecil, tutupSemua } from '@base/helper/testing/main-soal.testing';
import type { Exercise } from '@base/entity/course.model';

afterEach(tutupSemua);

const soalPilih = (n: number): Exercise => ({ type: 'choice', prompt: 'Pilih', question: `tanya${n}`, options: [`betul${n}`, `keliru${n}`], key: `zh:k${n}` });
const SOAL = [soalPilih(1), soalPilih(2), soalPilih(3)];

/** Soal yang sedang tampil menurut teks pertanyaannya. */
const sekarang = (akar: HTMLElement): Exercise => SOAL.find((s) => akar.querySelector('.pel__isi')!.textContent!.includes(s.question!))!;

/** Sesi dengan kedua pelajaran unit sudah selesai. */
function unitSelesai() {
  const sesi = sesiKecil(SOAL);
  sesi.progress.finish({ id: 't-1' }, 10);
  sesi.progress.finish({ id: 't-2' }, 10);
  return sesi;
}

describe('Ujian akhir unit', () => {
  it('kartu tidak muncul selama unit belum selesai, dan alamat langsung ditolak', async () => {
    const sesi = sesiKecil(SOAL);
    sesi.progress.finish({ id: 't-1' }, 10);
    const { akar } = await bukaAlamat(sesi, '/unit/u1');
    expect(akar.querySelector('.kartu-ujian')).toBeNull();
    const langsung = await bukaAlamat(sesi, '/ujian/u1');
    expect(langsung.akar.textContent).toContain('Ujian belum terbuka');
  });

  it('keterangan, soal salah tidak diulang, hasil, lalu nilai terbaik di kartu tidak tertimpa', async () => {
    const sesi = unitSelesai();
    const xp = sesi.progress.xp;
    const peta = await bukaAlamat(sesi, '/unit/u1');
    ketuk(screen.getByRole('button', { name: 'Ujian akhir unit, Belum dicoba' }));
    await waitFor(() => expect(window.location.hash).toBe('#/ujian/u1'));
    expect(peta.akar).toBeTruthy();

    const { akar } = await bukaAlamat(sesi, '/ujian/u1');
    expect(akar.textContent).toContain('3 soal, tiap soal dijawab satu kali. Lulus kalau benar 80%.');
    klik(akar, 'Mulai ujian');
    for (let i = 0; i < 3; i++) jawab(akar, sekarang(akar), true);
    expect(akar.querySelector('h1')?.textContent).toBe('Lulus');
    expect(akar.textContent).toContain('100%');
    expect(akar.querySelector('.ujian__lemah')).toBeNull();

    klik(akar, 'Ulangi ujian');
    jawab(akar, sekarang(akar), false);
    jawab(akar, sekarang(akar), true);
    jawab(akar, sekarang(akar), true);
    expect(akar.querySelector('h1')?.textContent).toBe('Belum lulus');
    expect(akar.textContent).toContain('66%');
    expect(akar.querySelector('.ujian__lemah')?.textContent).toContain('Pelajaran uji (1 salah)');
    expect(sesi.progress.examBest).toEqual({ u1: 100 });
    expect(sesi.progress.xp).toBe(xp);
    expect(Object.keys(sesi.progress.mistakes)).toHaveLength(1);

    const lagi = await bukaAlamat(sesi, '/unit/u1');
    expect(lagi.akar.querySelector('.kartu-ujian')?.getAttribute('aria-label')).toBe('Ujian akhir unit, Lulus 100%');
  });

  it('keluar di tengah: nilai tidak disimpan, jawaban yang diperiksa tetap masuk buku', async () => {
    const sesi = unitSelesai();
    const { akar } = await bukaAlamat(sesi, '/ujian/u1');
    klik(akar, 'Mulai ujian');
    jawab(akar, sekarang(akar), false);
    ketuk(screen.getByRole('button', { name: 'Tutup pelajaran' }));
    expect(screen.getByRole('alertdialog').textContent).toContain('Nilai ujian tidak disimpan.');
    klik(screen.getByRole('alertdialog'), 'Keluar');
    await waitFor(() => expect(window.location.hash).toBe('#/peta'));
    expect(sesi.progress.examBest).toEqual({});
    expect(Object.keys(sesi.progress.mistakes)).toHaveLength(1);
  });
});
