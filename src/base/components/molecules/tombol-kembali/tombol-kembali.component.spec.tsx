// Tes molekul TombolKembali: mundur bila ada riwayat, kalau tidak ke tujuan cadangan.
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { TombolKembali } from './tombol-kembali.component';

describe('TombolKembali', () => {
  it('mundur bila ada riwayat', () => {
    const back = vi.fn();
    const cadangan = vi.fn();
    render(<TombolKembali cadangan={cadangan} riwayat={{ length: 3, back }} />);
    fireEvent.click(screen.getByRole('button', { name: 'Kembali' }));
    expect(back).toHaveBeenCalled();
    expect(cadangan).not.toHaveBeenCalled();
  });

  it('tanpa riwayat memakai tujuan cadangan', () => {
    const cadangan = vi.fn();
    render(<TombolKembali cadangan={cadangan} riwayat={{ length: 1, back: vi.fn() }} />);
    fireEvent.click(screen.getByRole('button'));
    expect(cadangan).toHaveBeenCalled();
  });
});
