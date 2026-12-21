// Tes kamus Inggris: kosakata unik dari materi nyata, urut abjad, dan pencarian dua bahasa.
import { describe, expect, it } from 'vitest';
import { materiNyata } from '@base/helper/testing/materi.testing';
import { cariKataInggris, daftarKataInggris } from './kamus-inggris.util';

const semua = daftarKataInggris(materiNyata('english'));

describe('kamus Inggris', () => {
  it('berisi kosakata unik (tanpa beda huruf besar) urut abjad, dengan arti dan unit', () => {
    expect(semua.length).toBeGreaterThan(200);
    expect(new Set(semua.map((e) => e.word.toLowerCase())).size).toBe(semua.length);
    const kata = semua.map((e) => e.word);
    expect([...kata].sort((a, b) => a.localeCompare(b, 'en', { sensitivity: 'base' }))).toEqual(kata);
    expect(semua.every((e) => e.unit.includes(' · '))).toBe(true);
  });

  it('mencari di kata atau arti; yang diawali kata kunci lebih dulu', () => {
    const contoh = semua.find((e) => e.meaning.length > 3)!;
    expect(cariKataInggris(semua, contoh.word)[0]!.word.toLowerCase().startsWith(contoh.word.toLowerCase())).toBe(true);
    expect(cariKataInggris(semua, contoh.meaning).map((e) => e.word)).toContain(contoh.word);
    expect(cariKataInggris(semua, '  ')).toHaveLength(semua.length);
    expect(cariKataInggris(semua, 'qqqqzz')).toEqual([]);
  });
});
