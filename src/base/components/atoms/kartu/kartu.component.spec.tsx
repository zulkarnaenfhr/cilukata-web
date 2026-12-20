// Tes atom Kartu.
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { Kartu } from './kartu.component';

describe('Kartu', () => {
  it('memakai elemen yang diminta dan meneruskan atribut', () => {
    render(<Kartu tag="article" kelas="kartu-panduan" aria-label="Panduan" data-x="1">isi</Kartu>);
    const a = screen.getByLabelText('Panduan');
    expect(a.tagName).toBe('ARTICLE');
    expect(a.className).toBe('kartu kartu-panduan');
    expect(a.getAttribute('data-x')).toBe('1');
  });

  it('button bertipe button, bisa diketuk, dan bisa disorot sebagai "Sekarang"', () => {
    const klik = vi.fn();
    render(<Kartu tag="button" sekarang onClick={klik}>Pelajaran</Kartu>);
    const b = screen.getByRole('button', { name: 'Pelajaran' });
    expect(b.getAttribute('type')).toBe('button');
    expect(b.className).toBe('kartu kartu--sekarang');
    fireEvent.click(b);
    expect(klik).toHaveBeenCalled();
  });
});
