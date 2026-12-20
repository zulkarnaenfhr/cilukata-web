// Tes molekul TombolLewati.
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { TombolLewati } from './tombol-lewati.component';

describe('TombolLewati', () => {
  it('menampilkan teks dengan ikon dan memanggil onKlik', () => {
    const klik = vi.fn();
    const { container } = render(<TombolLewati teks="Lagi tidak bisa dengar" ikon="speakerMati" onKlik={klik} />);
    expect(container.querySelector('svg')).not.toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Lagi tidak bisa dengar' }));
    expect(klik).toHaveBeenCalled();
  });
});
