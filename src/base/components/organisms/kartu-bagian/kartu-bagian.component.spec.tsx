// Tes organisme KartuBagian.
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { KartuBagian } from './kartu-bagian.component';

describe('KartuBagian', () => {
  it('judul tingkat dua, tingkat CEFR, kemajuan bernama, dan hiasan Hanzi disembunyikan dari pembaca layar', () => {
    const { container } = render(<KartuBagian judul="Bagian 1" tingkat="A1" subjudul="Dasar" selesai={1} total={4} hiasan="一" />);
    expect(screen.getByRole('heading', { level: 2, name: 'Bagian 1' })).toBeTruthy();
    expect(container.querySelector('.bagian__tingkat')?.textContent).toBe('A1');
    expect(screen.getByRole('progressbar', { name: 'Kemajuan Bagian 1' }).getAttribute('aria-valuenow')).toBe('25');
    expect(container.querySelector('.bagian__hiasan')?.getAttribute('aria-hidden')).toBe('true');
    expect(screen.queryByRole('button')).toBeNull();
  });

  it('tombol "Mulai dari bagian ini" hanya bila ada aksinya; bagian kosong tidak membagi nol', () => {
    const mulai = vi.fn();
    render(<KartuBagian judul="B" subjudul="s" selesai={0} total={0} onMulaiDariSini={mulai} />);
    expect(screen.getByRole('progressbar').getAttribute('aria-valuenow')).toBe('0');
    fireEvent.click(screen.getByRole('button', { name: 'Mulai dari bagian ini' }));
    expect(mulai).toHaveBeenCalled();
  });

  it('label "beta" di kepala bagian hanya bila diminta', () => {
    const { container, rerender } = render(<KartuBagian judul="B" tingkat="N2" subjudul="s" selesai={0} total={1} beta />);
    expect(container.querySelector('.bagian__beta')?.textContent).toBe('beta');
    rerender(<KartuBagian judul="B" tingkat="N3" subjudul="s" selesai={0} total={1} />);
    expect(container.querySelector('.bagian__beta')).toBeNull();
  });
});
