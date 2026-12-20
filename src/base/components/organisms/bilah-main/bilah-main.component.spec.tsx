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
});
