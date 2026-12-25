// Tes molekul KepalaGambar.
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { KepalaGambar } from './kepala-gambar.component';

describe('KepalaGambar', () => {
  it('gambar hiasan, dengan tombol kembali dan pil judul di atasnya', () => {
    const { container } = render(<KepalaGambar tempat="taman" kembali={<button type="button">Kembali</button>} pil="Menyimak"><span /></KepalaGambar>);
    expect(container.querySelector('.panggung-desa')!.getAttribute('aria-hidden')).toBe('true');
    expect(screen.getByRole('button', { name: 'Kembali' })).toBeTruthy();
    expect(container.querySelector('.atas .pil')!.textContent).toBe('Menyimak');
  });

  it('tanpa tombol dan pil tidak ada bilah atas', () => {
    expect(render(<KepalaGambar tempat="taman"><span /></KepalaGambar>).container.querySelector('.atas')).toBeNull();
  });
});
