// Tes organisme PemberitahuanAplikasi: kartu pembaruan dan petunjuk pasang muncul sesuai keadaan.
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { PemberitahuanAplikasi } from './pemberitahuan-aplikasi.component';

const AKSI = { perbarui: () => {}, tutupPetunjuk: () => {} };

describe('PemberitahuanAplikasi', () => {
  it('tanpa keperluan tidak menampilkan kartu apa pun', () => {
    render(<PemberitahuanAplikasi pembaruan={false} petunjukPasang={false} {...AKSI} />);
    expect(screen.queryByRole('region')).toBeNull();
  });

  it('versi baru: kartu "Versi baru tersedia" dengan tombol Perbarui sekarang', () => {
    const perbarui = vi.fn();
    render(<PemberitahuanAplikasi pembaruan petunjukPasang={false} perbarui={perbarui} tutupPetunjuk={() => {}} />);
    expect(screen.getByRole('region', { name: 'Versi baru tersedia' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Perbarui sekarang' }));
    expect(perbarui).toHaveBeenCalledTimes(1);
  });

  it('petunjuk pasang: menyebut Bagikan dan Tambah ke Layar Utama, dan bisa ditutup', () => {
    const tutup = vi.fn();
    render(<PemberitahuanAplikasi pembaruan={false} petunjukPasang perbarui={() => {}} tutupPetunjuk={tutup} />);
    expect(screen.getByText(/Bagikan.*Tambah ke Layar Utama/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Tutup petunjuk pasang' }));
    expect(tutup).toHaveBeenCalledTimes(1);
  });

  it('petunjuk pasang: memperingatkan kemajuan bisa jadi tidak ikut, jadi simpan cadangan dulu lalu pulihkan', () => {
    render(<PemberitahuanAplikasi pembaruan={false} petunjukPasang {...AKSI} />);
    const isi = screen.getByRole('region', { name: 'Pasang di layar utama' }).textContent;
    expect(isi).toMatch(/kemajuan.*bisa jadi tidak ikut/i);
    expect(isi).toMatch(/simpan cadangan di Profil.*pulihkan di aplikasi terpasang/i);
  });

  it('wadah status selalu ada supaya kartu yang muncul belakangan diumumkan', () => {
    render(<PemberitahuanAplikasi pembaruan={false} petunjukPasang={false} {...AKSI} />);
    expect(screen.getByRole('status')).toBeTruthy();
  });
});
