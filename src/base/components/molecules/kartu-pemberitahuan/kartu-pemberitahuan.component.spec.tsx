// Tes molekul KartuPemberitahuan: judul, isi, aksi, dan tombol tutup bernama.
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { KartuPemberitahuan } from './kartu-pemberitahuan.component';

describe('KartuPemberitahuan', () => {
  it('kawasan bernama judulnya, memuat isi, dan aksi memanggil fungsinya', () => {
    const klik = vi.fn();
    render(<KartuPemberitahuan judul="Versi baru tersedia" isi="Perbarui ya" aksi={{ teks: 'Perbarui sekarang', onKlik: klik }} />);
    expect(screen.getByRole('region', { name: 'Versi baru tersedia' })).toBeTruthy();
    expect(screen.getByText('Perbarui ya')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Perbarui sekarang' }));
    expect(klik).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole('button', { name: 'Tutup' })).toBeNull();
  });

  it('tombol tutup hanya ada bila diberi dan memakai label sendiri', () => {
    const tutup = vi.fn();
    render(<KartuPemberitahuan judul="J" isi="I" onTutup={tutup} labelTutup="Tutup petunjuk" />);
    fireEvent.click(screen.getByRole('button', { name: 'Tutup petunjuk' }));
    expect(tutup).toHaveBeenCalledTimes(1);
  });

  it('ringkas: judul hanya untuk pembaca layar, tanpa paragraf bila tidak ada isi', () => {
    render(<KartuPemberitahuan ringkas judul="Sudah bisa sedikit?" aksi={{ teks: 'Coba tes', onKlik: () => {} }} />);
    const kartu = screen.getByRole('region', { name: 'Sudah bisa sedikit?' });
    expect(screen.getByText('Sudah bisa sedikit?').className).toBe('sr-saja');
    expect(kartu.querySelector('.pemberitahuan__isi')).toBeNull();
    expect(screen.getByRole('button', { name: 'Coba tes' })).toBeTruthy();
  });
});
