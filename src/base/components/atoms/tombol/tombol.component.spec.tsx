// Tes atom Tombol: gaya, label, klik, dan tombol mati.
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { Tombol } from './tombol.component';

describe('Tombol', () => {
  it('memakai gaya dan label, dan memanggil onKlik', () => {
    const onKlik = vi.fn();
    render(<Tombol gaya="kedua" label="Periksa jawaban" kelas="btn--kecil" onKlik={onKlik}>Periksa</Tombol>);
    const b = screen.getByRole('button', { name: 'Periksa jawaban' });
    expect(b.getAttribute('type')).toBe('button');
    expect(b.className).toBe('btn btn--kedua btn--kecil');
    fireEvent.click(b);
    expect(onKlik).toHaveBeenCalledTimes(1);
  });

  it('gaya bawaan utama; tombol mati tidak bisa diklik', () => {
    const onKlik = vi.fn();
    render(<Tombol disabled onKlik={onKlik}>Lanjut</Tombol>);
    const b = screen.getByRole('button', { name: 'Lanjut' }) as HTMLButtonElement;
    expect(b.className).toBe('btn btn--utama');
    expect(b.disabled).toBe(true);
    fireEvent.click(b);
    expect(onKlik).not.toHaveBeenCalled();
  });
});
