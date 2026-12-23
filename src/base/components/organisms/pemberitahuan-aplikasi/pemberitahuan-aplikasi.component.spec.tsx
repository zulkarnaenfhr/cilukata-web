// Tes organisme PemberitahuanAplikasi: kartu pembaruan dan petunjuk pasang muncul sesuai keadaan.
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { PemberitahuanAplikasi } from './pemberitahuan-aplikasi.component';

const AKSI = { perbarui: () => {}, tutupPetunjuk: () => {}, caraPasang: 'ios' as const, pasang: () => {} };

describe('PemberitahuanAplikasi', () => {
  it('tanpa keperluan tidak menampilkan kartu apa pun', () => {
    render(<PemberitahuanAplikasi pembaruan={false} petunjukPasang={false} {...AKSI} />);
    expect(screen.queryByRole('region')).toBeNull();
  });

  it('versi baru: kartu "Versi baru tersedia" dengan tombol Perbarui sekarang', () => {
    const perbarui = vi.fn();
    render(<PemberitahuanAplikasi pembaruan petunjukPasang={false} {...AKSI} perbarui={perbarui} />);
    expect(screen.getByRole('region', { name: 'Versi baru tersedia' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Perbarui sekarang' }));
    expect(perbarui).toHaveBeenCalledTimes(1);
  });

  it('ajakan pasang: ada tombol simpan ke layar utama dengan langkahnya, dan bisa ditutup', () => {
    const tutup = vi.fn();
    render(<PemberitahuanAplikasi pembaruan={false} petunjukPasang {...AKSI} tutupPetunjuk={tutup} />);
    fireEvent.click(screen.getByRole('button', { name: 'Simpan ke layar utama' }));
    expect(screen.getByText(/Bagikan.*Tambah ke Layar Utama/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Tutup petunjuk pasang' }));
    expect(tutup).toHaveBeenCalledTimes(1);
  });

  it('ajakan pasang tanpa akun: memperingatkan kemajuan bisa jadi tidak ikut, jadi simpan cadangan dulu', () => {
    render(<PemberitahuanAplikasi pembaruan={false} petunjukPasang {...AKSI} />);
    const isi = screen.getByRole('region', { name: 'Pasang di layar utama' }).textContent;
    expect(isi).toMatch(/kemajuan.*bisa jadi tidak ikut/i);
    expect(isi).toMatch(/simpan cadangan di Profil.*pulihkan di aplikasi terpasang/i);
  });

  it('ajakan pasang dengan akun: cukup satu baris tombol, tanpa paragraf penjelasan', () => {
    render(<PemberitahuanAplikasi pembaruan={false} petunjukPasang {...AKSI} akun />);
    const ajakan = screen.getByRole('region', { name: 'Pasang di layar utama' });
    expect(ajakan.className).toContain('pemberitahuan--ringkas');
    expect(ajakan.querySelector('.pemberitahuan__isi')).toBeNull();
  });

  it('wadah status selalu ada supaya kartu yang muncul belakangan diumumkan', () => {
    render(<PemberitahuanAplikasi pembaruan={false} petunjukPasang={false} {...AKSI} />);
    expect(screen.getByRole('status')).toBeTruthy();
  });
});
