// Tes format waktu: lama pelajaran "m:dd" dan jam lokal "HH.mm".
import { describe, expect, it } from 'vitest';
import { formatJam, formatWaktu } from './waktu.util';

describe('formatWaktu', () => {
  it('menit dan detik dua angka; negatif dianggap nol; pecahan dibulatkan', () => {
    expect(formatWaktu(0)).toBe('0:00');
    expect(formatWaktu(65)).toBe('1:05');
    expect(formatWaktu(-4)).toBe('0:00');
    expect(formatWaktu(59.6)).toBe('1:00');
  });
});

describe('formatJam', () => {
  it('jam dan menit lokal dengan titik, dua angka', () => {
    expect(formatJam(new Date(2026, 11, 21, 9, 5).getTime())).toBe('09.05');
    expect(formatJam(new Date(2026, 11, 21, 23, 40).getTime())).toBe('23.40');
  });
});
