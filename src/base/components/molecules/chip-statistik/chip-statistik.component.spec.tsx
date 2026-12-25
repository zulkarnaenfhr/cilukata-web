// Tes molekul ChipStatistik.
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { ChipStatistik } from './chip-statistik.component';

describe('ChipStatistik', () => {
  it('punya nama untuk pembaca layar dan kelas sesuai pilihan', () => {
    render(<><ChipStatistik label="Hari beruntun 0 hari" redup>0</ChipStatistik><ChipStatistik label="15 poin" xp>15</ChipStatistik></>);
    expect(screen.getByRole('img', { name: 'Hari beruntun 0 hari' }).className).toBe('statistik__item statistik__redup');
    expect(screen.getByRole('img', { name: '15 poin' }).className).toBe('statistik__item statistik__xp');
  });
});
