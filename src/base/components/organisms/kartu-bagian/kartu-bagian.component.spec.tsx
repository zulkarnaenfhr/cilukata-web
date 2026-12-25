// Tes organisme KartuBagian.
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { KartuBagian } from './kartu-bagian.component';

describe('KartuBagian', () => {
  it('judul tingkat dua dan tingkat CEFR, tanpa tombol bila tanpa aksi', () => {
    const { container } = render(<KartuBagian judul="Bagian 1" tingkat="A1" subjudul="Dasar" />);
    expect(screen.getByRole('heading', { level: 2, name: 'Bagian 1' })).toBeTruthy();
    expect(container.querySelector('.bagian__tingkat')?.textContent).toBe('A1');
    expect(screen.queryByRole('button')).toBeNull();
  });

  it('tombol "Mulai dari bagian ini" hanya bila ada aksinya', () => {
    const mulai = vi.fn();
    render(<KartuBagian judul="B" subjudul="s" onMulaiDariSini={mulai} />);
    fireEvent.click(screen.getByRole('button', { name: 'Mulai dari bagian ini' }));
    expect(mulai).toHaveBeenCalled();
  });

  it('label "beta" di kepala bagian hanya bila diminta', () => {
    const { container, rerender } = render(<KartuBagian judul="B" tingkat="N2" subjudul="s" beta />);
    expect(container.querySelector('.bagian__beta')?.textContent).toBe('beta');
    rerender(<KartuBagian judul="B" tingkat="N3" subjudul="s" />);
    expect(container.querySelector('.bagian__beta')).toBeNull();
  });
});
