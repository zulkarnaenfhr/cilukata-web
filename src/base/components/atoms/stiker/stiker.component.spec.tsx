// Tes atom Stiker: tiap jenis punya gambar sendiri yang hanya hiasan.
import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { SEMUA_STIKER } from '@service/stiker.service';
import { Stiker } from './stiker.component';

describe('Stiker', () => {
  it('tiap jenis punya gambar berbeda, disembunyikan dari pembaca layar, dengan ukuran yang diminta', () => {
    const gambar = SEMUA_STIKER.map((jenis) => render(<Stiker jenis={jenis} ukuran={56} />).container.querySelector('svg')!);
    expect(gambar.every((s) => s.getAttribute('aria-hidden') === 'true' && s.getAttribute('width') === '56' && s.childElementCount > 0)).toBe(true);
    expect(new Set(gambar.map((s) => s.innerHTML)).size).toBe(SEMUA_STIKER.length);
  });
});
