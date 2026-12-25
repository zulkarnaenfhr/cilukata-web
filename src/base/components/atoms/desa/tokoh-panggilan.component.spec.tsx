// Tes TokohPanggilan: hewan tiap tokoh, latar rumahnya, nama untuk pembaca layar, dan raut.
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { panggilanNyata } from '@base/helper/testing/panggilan.testing';
import { hewanTokoh, latarTokoh, TokohPanggilan } from './tokoh-panggilan.component';

describe('TokohPanggilan', () => {
  it('tiap bahasa punya empat hewan berbeda, dan latarnya rumah hewan itu', () => {
    for (const daftar of Object.values(panggilanNyata().tokoh)) expect(new Set(daftar.map((t) => hewanTokoh(t))).size).toBe(daftar.length);
    expect(latarTokoh({ id: 'emma' })).toBe('kedai');
    expect(hewanTokoh({ id: 'baru', panda: true })).toBe('panda');
    expect(hewanTokoh({ id: 'baru' })).toBe('kucing');
  });

  it('bernama tokohnya kecuali hiasan; data bicara, mendengar, dan raut terbaca', () => {
    const { container, rerender } = render(<TokohPanggilan tokoh={{ nama: 'Li Na', id: 'lina' }} />);
    expect(screen.getByRole('img', { name: 'Li Na' })).toBeTruthy();
    expect(container.querySelector('.tokoh__raut')).toBeNull();
    const diam = container.querySelector('.desa')!.innerHTML;
    rerender(<TokohPanggilan tokoh={{ nama: 'Li Na', id: 'lina' }} hiasan bicara mendengar ekspresi="senang" />);
    expect(screen.queryByRole('img')).toBeNull();
    expect(container.querySelector('.desa')!.innerHTML).not.toBe(diam);
    expect(container.querySelector('.tokoh')!.getAttribute('data-mendengar')).toBe('ya');
    expect(container.querySelector('.tokoh__kilau')).not.toBeNull();
    rerender(<TokohPanggilan tokoh={{ nama: 'Li Na', id: 'lina' }} ekspresi="berpikir" />);
    expect(container.querySelectorAll('.tokoh__pikir-titik')).toHaveLength(3);
  });
});
