// Tes alur tes penempatan: ajakan di peta, soal per bagian, saran, dan lompat.
import { screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { bukaAlamat, jawab, ketuk, klik, sesiKecil, tutupSemua } from '@base/helper/testing/main-soal.testing';
import type { CourseSection, Exercise } from '@base/entity/course.model';

afterEach(tutupSemua);

const soalPilih = (n: number): Exercise => ({ type: 'choice', prompt: 'Pilih', question: `tanya${n}`, options: [`betul${n}`, `keliru${n}`], key: `zh:k${n}` });
const SOAL = Array.from({ length: 12 }, (_, i) => soalPilih(i + 1));

/** Satu bagian dengan satu pelajaran berisi soal nomor `dari` sampai `dari + 5`. */
const bagian = (n: number, dari: number): CourseSection => ({
  id: `s${n}`, title: `Bagian ${n}`, subtitle: `Isi bagian ${n}`, units: [
    { id: `u${n}`, title: `Unit ${n}`, subtitle: 'Sub', color: '#000000', lessons: [
      { id: `p${n}`, title: `Pelajaran ${n}`, subtitle: 'Sub', icon: 'book.fill', exercises: SOAL.slice(dari, dari + 6) },
    ] },
  ],
});
const sesiTiga = () => sesiKecil([], { sections: [bagian(1, 0), bagian(2, 0), bagian(3, 6)] });

/** Soal yang sedang tampil. */
const sekarang = (akar: HTMLElement): Exercise => SOAL.find((s) => akar.querySelector('.pel__isi')!.textContent!.includes(`${s.question!}betul`) || akar.querySelector('.pel__isi')!.textContent!.includes(`${s.question!}keliru`))!;

describe('Tes penempatan', () => {
  it('ajakan di peta bisa ditutup dan tidak muncul lagi', async () => {
    const sesi = sesiTiga();
    const { akar } = await bukaAlamat(sesi, '/peta');
    expect(akar.textContent).toContain('Sudah bisa sedikit?');
    ketuk(screen.getByRole('button', { name: 'Tutup ajakan tes penempatan' }));
    expect(akar.textContent).not.toContain('Sudah bisa sedikit?');
    expect(sesi.progress.placementDismissed).toBe(true);
  });

  it('lulus Bagian 2 lalu gagal di Bagian 3: disarankan Bagian 3; "Mulai di sini" melewati yang sebelumnya', async () => {
    const sesi = sesiTiga();
    const peta = await bukaAlamat(sesi, '/peta');
    klik(peta.akar, 'Coba tes penempatan');
    await waitFor(() => expect(window.location.hash).toBe('#/tes-penempatan'));
    const { akar } = await bukaAlamat(sesi, '/tes-penempatan');
    expect(akar.textContent).toContain('Tiap soal dijawab satu kali, tanpa poin.');
    klik(akar, 'Mulai tes');
    for (let i = 0; i < 6; i++) jawab(akar, sekarang(akar), i !== 0); // satu salah: masih lulus
    for (let i = 0; i < 6; i++) jawab(akar, sekarang(akar), i > 1); // dua salah: berhenti
    expect(akar.querySelector('h1')?.textContent).toBe('Saran: mulai di Bagian 3');
    expect(akar.textContent).toContain('Isi bagian 3');
    expect(sesi.progress.mistakes).toEqual({});
    expect(sesi.progress.xp).toBe(0);
    expect(sesi.progress.streak).toBe(0);
    klik(akar, 'Mulai di sini');
    await waitFor(() => expect(window.location.hash).toBe('#/peta'));
    expect(sesi.progress.currentLesson()?.id).toBe('p3');
    expect(sesi.progress.placementDismissed).toBe(true);
  });

  it('gagal di Bagian 2: mulai dari awal; "Tetap seperti sekarang" tidak melewati apa pun', async () => {
    const sesi = sesiTiga();
    const { akar } = await bukaAlamat(sesi, '/tes-penempatan');
    klik(akar, 'Mulai tes');
    for (let i = 0; i < 6; i++) jawab(akar, sekarang(akar), false);
    expect(akar.querySelector('h1')?.textContent).toBe('Saran: mulai di Bagian 1');
    klik(akar, 'Tetap seperti sekarang');
    expect(sesi.progress.currentLesson()?.id).toBe('p1');
  });

  it('keluar di tengah tidak mengubah apa pun; Profil punya tombol tes penempatan', async () => {
    const sesi = sesiTiga();
    const { akar } = await bukaAlamat(sesi, '/tes-penempatan');
    klik(akar, 'Mulai tes');
    jawab(akar, sekarang(akar), true);
    ketuk(screen.getByRole('button', { name: 'Tutup pelajaran' }));
    expect(screen.getByRole('alertdialog').textContent).toContain('Tidak ada yang berubah.');
    klik(screen.getByRole('alertdialog'), 'Keluar');
    await waitFor(() => expect(window.location.hash).toBe('#/peta'));
    expect(sesi.progress.placementDismissed).toBe(false);
    expect(sesi.progress.currentLesson()?.id).toBe('p1');
    const profil = await bukaAlamat(sesi, '/profil');
    klik(profil.akar, 'Tes penempatan');
    await waitFor(() => expect(window.location.hash).toBe('#/tes-penempatan'));
  });
});
