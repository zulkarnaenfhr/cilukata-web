// Tes alur buku kesalahan dan pemanasan 1 menit: dicatat di pelajaran, tampil di buku, dilatih, dan dipanaskan.
import { screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { adaHasil, bukaAlamat, jawab, ketuk, klik, sesiKecil, tutupSemua } from '@base/helper/testing/main-soal.testing';
import type { Exercise } from '@base/entity/course.model';

afterEach(tutupSemua);

const soalPilih = (n: number): Exercise => ({ type: 'choice', prompt: 'Pilih', question: `tanya${n}`, options: [`betul${n}`, `keliru${n}`], key: `zh:k${n}` });
const SOAL = [soalPilih(1), soalPilih(2)];

/** Soal yang sedang tampil menurut teks pertanyaannya. */
const sekarang = (akar: HTMLElement): Exercise => SOAL.find((s) => akar.querySelector('.pel__isi')!.textContent!.includes(s.question!))!;

describe('Buku kesalahan', () => {
  it('kosong: keterangan tanpa tombol latihan; tombolnya tetap ada di peta tanpa angka', async () => {
    const sesi = sesiKecil(SOAL);
    const peta = await bukaAlamat(sesi, '/peta');
    ketuk(screen.getByRole('button', { name: 'Buku kesalahan' }));
    await waitFor(() => expect(window.location.hash).toBe('#/buku'));
    const buku = await bukaAlamat(sesi, '/buku');
    expect(buku.akar.textContent).toContain('Belum ada kesalahan.');
    expect(screen.queryByRole('button', { name: 'Latihan' })).toBeNull();
    expect(peta.akar).toBeTruthy();
  });

  it('daftar lalu latihan: tanpa poin, hasil "Latihan selesai.", dua kali benar mengeluarkan soal', async () => {
    const sesi = sesiKecil(SOAL);
    sesi.progress.noteAnswer('zh:k1', false);
    const { akar } = await bukaAlamat(sesi, '/buku');
    expect(akar.textContent).toContain('tanya1');
    expect(akar.textContent).toContain('Jawaban: betul1');
    expect(akar.textContent).toContain('salah 1 kali');
    klik(akar, 'Latihan');
    jawab(akar, sekarang(akar), true);
    expect(adaHasil(akar)).toBe(true);
    expect(akar.textContent).toContain('Semua ketahuan!');
    expect(akar.querySelector('.hasil')!.textContent).not.toContain('XP');
    expect(sesi.progress.xp).toBe(0);
    expect(sesi.progress.streak).toBe(1);
    klik(akar, 'Lanjut');
    klik(akar, 'Latihan');
    jawab(akar, sekarang(akar), true);
    klik(akar, 'Lanjut');
    expect(akar.textContent).toContain('Belum ada kesalahan.');
  });

  it('markdown di petunjuk, soal, dan jawaban tampil sebagai penekanan, bukan tanda bintang', async () => {
    const sesi = sesiKecil([{ type: 'choice', prompt: 'Huruf **c** dalam pinyin', question: 'Bunyi *c*?', options: ['seperti **ts**', 'k'], key: 'zh:md' }]);
    sesi.progress.noteAnswer('zh:md', false);
    const { akar } = await bukaAlamat(sesi, '/buku');
    expect(akar.textContent).toContain('Huruf c dalam pinyin');
    expect(akar.textContent).not.toContain('*');
    expect([...akar.querySelectorAll('.buku__baris strong, .buku__baris em')].map((x) => x.textContent)).toEqual(['c', 'c', 'ts']);
  });

  it('keluar di tengah latihan: konfirmasi dengan peringatan latihan', async () => {
    const sesi = sesiKecil(SOAL);
    sesi.progress.noteAnswer('zh:k1', false);
    const { akar } = await bukaAlamat(sesi, '/buku');
    klik(akar, 'Latihan');
    ketuk(screen.getByRole('button', { name: 'Tutup pelajaran' }));
    expect(screen.getByRole('alertdialog').textContent).toContain('Latihan belum selesai.');
  });
});

describe('Pemanasan', () => {
  it('tampil sebelum pelajaran baru, sekali sehari; selesai langsung masuk pelajaran tanpa poin', async () => {
    const sesi = sesiKecil(SOAL);
    sesi.progress.noteAnswer('zh:k1', false);
    const { akar } = await bukaAlamat(sesi, '/pelajaran/t-1');
    expect(akar.querySelector('.pel__judul')?.textContent).toBe('Pemanasan');
    expect(sesi.progress.warmupShownToday).toBe(true);
    jawab(akar, sekarang(akar), false);
    // Tanpa ulangan dan tanpa layar hasil: langsung pelajaran.
    expect(akar.querySelector('.pel__judul')).toBeNull();
    expect(adaHasil(akar)).toBe(false);
    expect(screen.getByRole('button', { name: 'Tutup pelajaran' })).toBeTruthy();
    expect(sesi.progress.xp).toBe(0);
    expect(sesi.progress.mistakes['zh:k1']?.wrong).toBe(2);

    const lagi = await bukaAlamat(sesi, '/pelajaran/t-1');
    expect(lagi.akar.querySelector('.pel__judul')).toBeNull();
  });

  it('bisa dilewati tanpa mengubah buku', async () => {
    const sesi = sesiKecil(SOAL);
    sesi.progress.noteAnswer('zh:k2', false);
    const { akar } = await bukaAlamat(sesi, '/pelajaran/t-1');
    ketuk(screen.getByRole('button', { name: 'Lewati pemanasan' }));
    expect(akar.querySelector('.pel__judul')).toBeNull();
    expect(sesi.progress.mistakes['zh:k2']).toMatchObject({ wrong: 1, right: 0 });
  });

  it('tidak tampil saat mengulang pelajaran yang sudah selesai', async () => {
    const sesi = sesiKecil(SOAL);
    sesi.progress.noteAnswer('zh:k1', false);
    sesi.progress.finish({ id: 't-1' }, 10);
    const { akar } = await bukaAlamat(sesi, '/pelajaran/t-1');
    expect(akar.querySelector('.pel__judul')).toBeNull();
    expect(sesi.progress.warmupShownToday).toBe(false);
  });
});
