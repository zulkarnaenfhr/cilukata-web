// Tes molekul GrupPilihan: peran radio, keadaan terpilih, ketukan, dan papan ketik.
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { GrupPilihan } from './grup-pilihan.component';

const PILIHAN = [
  { id: 'a', judul: 'Mandarin', hiasan: '中', label: 'Belajar Mandarin' },
  { id: 'b', judul: 'Inggris', keterangan: 'English' },
  { id: 'c', judul: 'Lainnya' },
];

describe('GrupPilihan', () => {
  it('kelompok radio dengan satu pilihan aktif yang bisa dituju Tab', () => {
    render(<GrupPilihan nama="Bahasa" pilihan={PILIHAN} terpilih="b" onPilih={() => {}} />);
    expect(screen.getByRole('radiogroup', { name: 'Bahasa' })).toBeTruthy();
    const radio = screen.getAllByRole('radio');
    expect(radio.map((r) => r.getAttribute('aria-checked'))).toEqual(['false', 'true', 'false']);
    expect(radio.map((r) => r.tabIndex)).toEqual([-1, 0, -1]);
    expect(screen.getByRole('radio', { name: 'Belajar Mandarin' })).toBeTruthy();
    expect(screen.getByText('English')).toBeTruthy();
  });

  it('mengetuk memilih', () => {
    const pilih = vi.fn();
    render(<GrupPilihan nama="Bahasa" pilihan={PILIHAN} terpilih="a" onPilih={pilih} />);
    fireEvent.click(screen.getByRole('radio', { name: /Inggris/ }));
    expect(pilih).toHaveBeenCalledWith('b');
  });

  it('panah memilih tetangga dan berputar di ujung; tombol lain diabaikan', () => {
    const pilih = vi.fn();
    render(<GrupPilihan nama="Bahasa" pilihan={PILIHAN} terpilih="c" onPilih={pilih} />);
    const radio = screen.getAllByRole('radio');
    fireEvent.keyDown(radio[2]!, { key: 'ArrowRight' });
    expect(pilih).toHaveBeenLastCalledWith('a');
    fireEvent.keyDown(radio[2]!, { key: 'ArrowUp' });
    expect(pilih).toHaveBeenLastCalledWith('b');
    pilih.mockClear();
    fireEvent.keyDown(radio[2]!, { key: 'a' });
    expect(pilih).not.toHaveBeenCalled();
  });
});
