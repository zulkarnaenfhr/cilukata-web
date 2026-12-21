// Tes molekul TombolMik: tulisan menurut keadaan, ketukan, dan keadaan nonaktif.
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { TombolMik } from './tombol-mik.component';

describe('TombolMik', () => {
  it('tulisan mengikuti keadaan: mulai, selesai, ulangi', () => {
    const { rerender } = render(<TombolMik merekam={false} sudahBicara={false} onKlik={() => {}} />);
    expect(screen.getByRole('button').textContent).toBe('Ketuk untuk bicara');
    rerender(<TombolMik merekam sudahBicara={false} onKlik={() => {}} />);
    expect(screen.getByRole('button').textContent).toBe('Selesai bicara');
    expect(screen.getByRole('button').getAttribute('data-merekam')).toBe('ya');
    rerender(<TombolMik merekam={false} sudahBicara onKlik={() => {}} />);
    expect(screen.getByRole('button').textContent).toBe('Ulangi');
  });

  it('memanggil onKlik; nonaktif tidak memanggil', () => {
    const klik = vi.fn();
    const { rerender } = render(<TombolMik merekam={false} sudahBicara={false} onKlik={klik} />);
    fireEvent.click(screen.getByRole('button'));
    expect(klik).toHaveBeenCalledTimes(1);
    rerender(<TombolMik merekam={false} sudahBicara={false} disabled onKlik={klik} />);
    fireEvent.click(screen.getByRole('button'));
    expect(klik).toHaveBeenCalledTimes(1);
  });
});
