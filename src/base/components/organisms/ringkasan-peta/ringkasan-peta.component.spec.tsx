// Tes organisme RingkasanPeta.
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { RingkasanPeta } from './ringkasan-peta.component';

describe('RingkasanPeta', () => {
  it('pelajaran berikutnya dengan tombol lanjut; tanpa kartu bila semua selesai', () => {
    const lanjut = vi.fn();
    const { container, rerender } = render(<RingkasanPeta judul="Salam" onLanjut={lanjut}><p>isi tambahan</p></RingkasanPeta>);
    expect(screen.getByRole('heading', { name: 'Salam' })).toBeTruthy();
    expect(screen.getByText('isi tambahan')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Lanjut belajar' }));
    expect(lanjut).toHaveBeenCalled();
    rerender(<RingkasanPeta judul={null} onLanjut={lanjut} />);
    expect(container.querySelector('.ringkasan-peta__kartu')).toBeNull();
  });
});
