// Tes atom Panda: empat suasana berbeda, disembunyikan dari pembaca layar, ukuran mengikuti perbandingan 100:115.
import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Panda } from './panda.component';

describe('Panda', () => {
  it('punya empat suasana yang berbeda', () => {
    const hasil = (['biasa', 'berpikir', 'senang', 'kaget'] as const).map((s) => render(<Panda suasana={s} />).container.innerHTML);
    expect(new Set(hasil).size).toBe(4);
  });

  it('disembunyikan dari pembaca layar dan tingginya 1,15 kali lebar', () => {
    const { container } = render(<Panda ukuran={100} />);
    expect(container.firstElementChild?.getAttribute('aria-hidden')).toBe('true');
    expect(container.querySelector('svg')?.getAttribute('height')).toBe('115');
  });
});
