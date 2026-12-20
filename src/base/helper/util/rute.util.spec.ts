// Tes pencocokan alamat rute (T10): pola dengan parameter dan pembacaan hash.
import { describe, expect, it } from 'vitest';
import { cocokkan, dariHash } from './rute.util';

describe('cocokkan dan dariHash', () => {
  it('mencocokkan pola dengan parameter dan mendekode alamat', () => {
    expect(cocokkan('/pelajaran/:id', '/pelajaran/b1-u1-l1')).toEqual({ id: 'b1-u1-l1' });
    expect(cocokkan('/pelajaran/:id', '/pelajaran/a%20b')).toEqual({ id: 'a b' });
    expect(cocokkan('/peta', '/peta/')).toEqual({});
    expect(cocokkan('/peta', '/lain')).toBeNull();
    expect(cocokkan('/pelajaran/:id', '/pelajaran')).toBeNull();
    expect(cocokkan('/pelajaran/:id', '/pelajaran/%E0%A4%A')).toBeNull();
  });

  it('dariHash mengubah hash menjadi alamat', () => {
    expect(dariHash('#/peta')).toBe('/peta');
    expect(dariHash('#peta')).toBe('/peta');
    expect(dariHash('')).toBe('');
    expect(dariHash('#')).toBe('');
  });
});
