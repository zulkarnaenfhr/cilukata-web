// Tes molekul BarisKata: isi baris dan tautannya.
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { BarisKata } from './baris-kata.component';

describe('BarisKata', () => {
  it('menampilkan Hanzi, tradisional, pinyin, arti, lencana buku, dan tautan ke detail', () => {
    render(<BarisKata entri={{ id: 12, simp: '学', trad: '學', py: 'xué', en: 'to learn/to study', idn: 'belajar', book: true }} />);
    const a = screen.getByRole('link');
    expect(a.getAttribute('href')).toBe(`#/kamus/kata/${encodeURIComponent('学')}/12`);
    for (const teks of ['学', '學', 'xué', 'belajar', 'to learn; to study', 'Buku']) expect(screen.getByText(teks)).toBeTruthy();
  });

  it('tanpa bentuk tradisional berbeda dan tanpa buku tidak menampilkan keduanya', () => {
    const { container } = render(<BarisKata entri={{ id: 1, simp: '人', trad: '人', py: 'rén', en: 'person', book: false }} />);
    expect(container.querySelector('.baris-kata__trad')).toBeNull();
    expect(screen.queryByText('Buku')).toBeNull();
  });
});
