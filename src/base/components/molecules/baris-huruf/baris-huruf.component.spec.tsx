// Tes molekul BarisHuruf: isi dan tautan ke detail aksara.
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { BarisHuruf } from './baris-huruf.component';

describe('BarisHuruf', () => {
  it('menampilkan aksara, pinyin, arti, goresan dan radikal, dengan tautan ke detail', () => {
    render(<BarisHuruf info={{ ch: '好', py: 'hǎo', def: 'good', radical: '女', strokeCount: 6 }} />);
    expect(screen.getByRole('link').getAttribute('href')).toBe(`#/kamus/huruf/${encodeURIComponent('好')}`);
    for (const teks of ['好', 'hǎo', 'good', '6 goresan · radikal 女']) expect(screen.getByText(teks)).toBeTruthy();
  });

  it('tanpa radikal memakai tanda hubung', () => {
    render(<BarisHuruf info={{ ch: '一', py: 'yī', strokeCount: 1 }} />);
    expect(screen.getByText('1 goresan · radikal -')).toBeTruthy();
  });
});
