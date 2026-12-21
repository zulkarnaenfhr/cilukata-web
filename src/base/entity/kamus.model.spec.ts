// Tes pembantu model kamus: arti Inggris, arti singkat, dan komponen aksara.
import { describe, expect, it } from 'vitest';
import { artiInggris, artiSingkat, komponenHuruf } from './kamus.model';

describe('arti', () => {
  it('arti Inggris dipecah di garis miring; arti singkat mendahulukan Indonesia, kalau tidak dua arti pertama', () => {
    expect(artiInggris({ en: 'hello/hi' })).toEqual(['hello', 'hi']);
    expect(artiSingkat({ en: 'hello/hi', idn: 'halo' })).toBe('halo');
    expect(artiSingkat({ en: 'a/b/c' })).toBe('a; b');
  });
});

describe('komponenHuruf', () => {
  it('membuang simbol susunan, tanda tanya, dan aksara itu sendiri', () => {
    expect(komponenHuruf({ ch: '好', decomp: '⿰女子' })).toEqual(['女', '子']);
    expect(komponenHuruf({ ch: '⺀', decomp: '？' })).toEqual([]);
    expect(komponenHuruf({ ch: '一', decomp: undefined })).toEqual([]);
  });
});
