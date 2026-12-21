// Tes organisme BilahMain.
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { BilahMain } from './bilah-main.component';

describe('BilahMain', () => {
  it('tombol Main memuat judul pelajaran dan tombol lokasi bernama; keduanya bekerja', () => {
    const main = vi.fn();
    const lokasi = vi.fn();
    render(<BilahMain judulSekarang="Salam" onMain={main} onKeSekarang={lokasi} />);
    fireEvent.click(screen.getByRole('button', { name: 'Main, Salam' }));
    fireEvent.click(screen.getByRole('button', { name: 'Ke pelajaran saat ini' }));
    expect(main).toHaveBeenCalled();
    expect(lokasi).toHaveBeenCalled();
  });

  it('semua selesai: kartu penutup tanpa tombol Main', () => {
    const { container } = render(<BilahMain judulSekarang={null} onMain={() => {}} onKeSekarang={() => {}} />);
    expect(container.querySelector('.main-bar__main')).toBeNull();
    expect(container.querySelector('.main-bar__selesai')?.textContent).toContain('Semua kata sudah ketahuan');
  });

  it('tombol Buku kesalahan: angka hanya bila ada isinya; tetap ada saat semua selesai', () => {
    const buka = vi.fn();
    const { rerender } = render(<BilahMain judulSekarang="Salam" onMain={() => {}} onKeSekarang={() => {}} buku={{ jumlah: 0, onBuka: buka }} />);
    expect(screen.getByRole('button', { name: 'Buku kesalahan' }).textContent).toBe('Kesalahan');
    rerender(<BilahMain judulSekarang={null} onMain={() => {}} onKeSekarang={() => {}} buku={{ jumlah: 3, onBuka: buka }} />);
    fireEvent.click(screen.getByRole('button', { name: 'Buku kesalahan, 3 soal' }));
    expect(buka).toHaveBeenCalled();
  });

  it('tombol Ulangan kosakata hanya bila ada kartu yang menunggu', () => {
    const buka = vi.fn();
    const { rerender } = render(<BilahMain judulSekarang="Salam" onMain={() => {}} onKeSekarang={() => {}} ulang={{ jumlah: 0, onBuka: buka }} />);
    expect(screen.queryByRole('button', { name: /Ulangan kosakata/ })).toBeNull();
    rerender(<BilahMain judulSekarang="Salam" onMain={() => {}} onKeSekarang={() => {}} ulang={{ jumlah: 7, onBuka: buka }} />);
    fireEvent.click(screen.getByRole('button', { name: 'Ulangan kosakata · 7 kartu' }));
    expect(buka).toHaveBeenCalled();
  });
});
