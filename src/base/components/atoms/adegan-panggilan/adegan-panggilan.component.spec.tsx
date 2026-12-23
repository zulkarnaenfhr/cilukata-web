// Tes atom AdeganPanggilan: pilihan latar menurut tokoh, gambar hiasan, dan tiap latar berbeda.
import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { panggilanNyata } from '@base/helper/testing/panggilan.testing';
import { AdeganPanggilan, adeganTokoh, type NamaAdegan } from './adegan-panggilan.component';

describe('AdeganPanggilan', () => {
  it('tiap tokoh di data (Mandarin, Inggris, Jepang) mendapat latar yang cocok', () => {
    const hasil = Object.values(panggilanNyata().tokoh).flat().map((t) => [t.id, adeganTokoh(t)]);
    expect(Object.fromEntries(hasil)).toEqual({
      wangming: 'asrama', lina: 'kafe', zhang: 'kelas', panda: 'bambu',
      jake: 'taman', emma: 'kafe', brown: 'kelas', 'panda-en': 'bambu',
      yui: 'taman', kenta: 'asrama', sensei: 'kelas', momo: 'bambu',
    });
  });

  it('tokoh yang belum dikenal: panda di hutan bambu, orang di kamar asrama', () => {
    expect(adeganTokoh({ id: 'baru', panda: true })).toBe('bambu');
    expect(adeganTokoh({ id: 'baru', panda: false })).toBe('asrama');
  });

  it('gambarnya hiasan, menutup seluruh panggung, dan tiap latar punya gambar sendiri', () => {
    const gambar = (['asrama', 'kafe', 'kelas', 'bambu', 'taman'] satisfies NamaAdegan[]).map((nama) => {
      const svg = render(<AdeganPanggilan nama={nama} />).container.querySelector('svg')!;
      expect(svg.getAttribute('aria-hidden')).toBe('true');
      expect(svg.getAttribute('data-adegan')).toBe(nama);
      expect(svg.getAttribute('preserveAspectRatio')).toBe('xMidYMax slice');
      expect(svg.textContent).toBe('');
      expect(svg.children.length).toBeGreaterThan(3);
      return svg.innerHTML;
    });
    expect(new Set(gambar).size).toBe(5);
  });
});
