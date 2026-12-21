// Tes hitungan goresan.
import { describe, expect, it } from 'vitest';
import { jarak, lamaGoresan, panjangGaris, pathGaris } from './goresan.util';

const GARIS = [{ x: 0, y: 0 }, { x: 300, y: 400 }, { x: 300, y: 500 }];

describe('goresan', () => {
  it('jarak, panjang, path, dan lama animasi', () => {
    expect(jarak(GARIS[0]!, GARIS[1]!)).toBe(500);
    expect(panjangGaris(GARIS)).toBe(600);
    expect(panjangGaris([])).toBe(0);
    expect(pathGaris(GARIS)).toBe('M0 0L300 400L300 500');
    expect(lamaGoresan(GARIS)).toBeCloseTo(0.25 + 600 / 1400);
  });
});
