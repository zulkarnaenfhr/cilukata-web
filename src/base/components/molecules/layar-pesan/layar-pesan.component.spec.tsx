// Tes molekul LayarPesan: judul menerima fokus, tingkat judul bisa dipilih, anak ikut digambar.
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { LayarPesan } from './layar-pesan.component';

describe('LayarPesan', () => {
  it('judul h1 berfokus, keterangan dan anak tampil', () => {
    render(<LayarPesan judul="Selesai." isi="3 kartu diulas."><button type="button">Kembali</button></LayarPesan>);
    const judul = screen.getByRole('heading', { level: 1, name: 'Selesai.' });
    expect(document.activeElement).toBe(judul);
    expect(screen.getByText('3 kartu diulas.')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Kembali' })).toBeTruthy();
  });

  it('bisa berupa judul tingkat 2', () => {
    render(<LayarPesan judul="Selesai." tingkat={2} />);
    expect(screen.getByRole('heading', { level: 2 })).toBeTruthy();
  });
});
