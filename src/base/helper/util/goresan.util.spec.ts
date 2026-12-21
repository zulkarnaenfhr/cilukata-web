// Tes hitungan goresan.
import { describe, expect, it } from 'vitest';
import { jarak, lamaGoresan, panjangGaris, pathGaris, pathPita } from './goresan.util';

const GARIS = [{ x: 0, y: 0 }, { x: 300, y: 400 }, { x: 300, y: 500 }];

describe('goresan', () => {
  it('jarak, panjang, path, dan lama animasi', () => {
    expect(jarak(GARIS[0]!, GARIS[1]!)).toBe(500);
    expect(panjangGaris(GARIS)).toBe(600);
    expect(panjangGaris([])).toBe(0);
    expect(pathGaris(GARIS)).toBe('M0 0L300 400L300 500');
    expect(lamaGoresan(GARIS)).toBeCloseTo(0.25 + 600 / 1400);
  });

  it('pita: bentuk goresan selebar lebar di kedua sisi garis, ujungnya tegak lurus garis', () => {
    const pita = pathPita([{ x: 100, y: 200 }, { x: 500, y: 200 }], 80);
    // Garis mendatar: sisi atas di y 160, sisi bawah di y 240, ditutup dengan Z.
    expect(pita).toBe('M100 240L500 240L500 160L100 160Z');
    expect(pathPita([{ x: 1, y: 1 }], 80)).toBe('');
  });
});
