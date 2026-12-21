// Tes atom KisiHanzi: gambar bernama, kotak 1024, dan isi sebagai anak.
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { KisiHanzi } from './kisi-hanzi.component';

describe('KisiHanzi', () => {
  it('berupa gambar bernama dengan kotak 1024 dan anak di dalamnya', () => {
    render(<KisiHanzi ukuran={170} label="Aksara 好"><path data-testid="isi" d="M0 0" /></KisiHanzi>);
    const svg = screen.getByRole('img', { name: 'Aksara 好' });
    expect(svg.getAttribute('viewBox')).toBe('0 0 1024 1024');
    expect(svg.getAttribute('width')).toBe('170');
    expect(svg.contains(screen.getByTestId('isi'))).toBe(true);
  });
});
