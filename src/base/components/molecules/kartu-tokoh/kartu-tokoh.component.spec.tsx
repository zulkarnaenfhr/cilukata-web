// Tes molekul KartuTokoh: isi, tanda terpilih, dan ketukan.
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { KartuTokoh } from './kartu-tokoh.component';

const TOKOH = { nama: 'Guru Zhang', hz: '张老师', peran: 'Guru bahasa Mandarin', kulit: '#EFC9A6', rambut: '#4A4A4A', baju: '#5B5F97', rambutPanjang: false, kacamata: true, panda: false };

describe('KartuTokoh', () => {
  it('menampilkan nama, Hanzi, dan peran; yang terpilih bertanda dan bisa diketuk', () => {
    const pilih = vi.fn();
    const { rerender } = render(<KartuTokoh tokoh={TOKOH} terpilih={false} onPilih={pilih} />);
    const tombol = screen.getByRole('button', { name: /Guru Zhang/ });
    expect(tombol.textContent).toBe('Guru Zhang张老师Guru bahasa Mandarin');
    expect(tombol.getAttribute('aria-pressed')).toBe('false');
    fireEvent.click(tombol);
    expect(pilih).toHaveBeenCalledTimes(1);
    rerender(<KartuTokoh tokoh={{ ...TOKOH, hz: 'Guru Zhang' }} terpilih onPilih={pilih} />);
    expect(screen.getByRole('button').getAttribute('aria-pressed')).toBe('true');
    expect(screen.getByRole('button').textContent).toBe('Guru ZhangGuru bahasa Mandarin');
  });

  it('temannya digambar cukup besar untuk dikenali', () => {
    const { container } = render(<KartuTokoh tokoh={TOKOH} terpilih={false} onPilih={() => {}} />);
    expect(container.querySelector('.tokoh svg')!.getAttribute('width')).toBe('80');
  });
});
