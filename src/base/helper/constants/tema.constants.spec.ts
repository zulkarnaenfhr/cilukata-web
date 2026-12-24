// Tes tema (T10): warna dari satu berkas, kontras, dan variabel CSS.
import { describe, expect, it } from 'vitest';
import { cssSemua } from '@base/helper/testing/css.testing';
import { HURUF, PASANGAN_KONTRAS, WARNA, WARNA_UNIT, pasangTema, rasioKontras, warnaUnit } from './tema.constants';

describe('tema', () => {
  it('rasio kontras: hitam-putih 21, warna sama 1', () => {
    expect(rasioKontras('#000000', '#FFFFFF')).toBeCloseTo(21, 0);
    expect(rasioKontras('#6B3FE0', '#6B3FE0')).toBeCloseTo(1, 5);
  });

  it('semua pasangan teks/latar yang dipakai lolos kontras minimal (AA)', () => {
    for (const [teks, latar, minimal] of PASANGAN_KONTRAS) {
      expect(rasioKontras(teks, latar), `${teks} di atas ${latar}`).toBeGreaterThanOrEqual(minimal);
    }
  });

  it('pasangTema memasang semua warna dan huruf sebagai variabel CSS', () => {
    const akar = document.createElement('div');
    pasangTema(akar);
    expect(akar.style.getPropertyValue('--latar')).toBe(WARNA.latar);
    expect(akar.style.getPropertyValue('--pilihan-muda')).toBe(WARNA.pilihanMuda);
    expect(akar.style.getPropertyValue('--teks-nonaktif')).toBe(WARNA.teksNonaktif);
    expect(akar.style.getPropertyValue('--huruf-hanzi')).toBe(HURUF.hanzi);
    for (const k of Object.keys(WARNA)) {
      const nama = '--' + k.replace(/[A-Z]/g, (h) => '-' + h.toLowerCase());
      expect(akar.style.getPropertyValue(nama), nama).not.toBe('');
    }
  });

  it('warna unit bergilir dari empat warna tema, dua unit bersebelahan tidak sama', () => {
    expect(WARNA_UNIT).toHaveLength(4);
    for (let i = 0; i < 12; i++) expect(warnaUnit(i)).not.toBe(warnaUnit(i + 1));
    expect(warnaUnit(4)).toBe(warnaUnit(0));
  });

  it('berkas CSS tidak memuat kode warna sendiri: semua warna lewat variabel tema', () => {
    const css = cssSemua();
    expect(css.match(/#[0-9a-fA-F]{3,8}\b/g)).toBeNull();
    // Setiap variabel yang dipakai CSS harus ada di tema (kecuali yang diisi per elemen lewat style).
    // `--tinggi-isi` bukan warna: tinggi isi halaman bertab, diisi CSS tata-letak-bertab.
    // `--n`, `--lebar`, `--tinggi` juga bukan warna: urutan batang gelombang dan ukuran yang diisi per elemen.
    const diisiPerElemen = new Set(['--warna-unit', '--warna-avatar', '--warna-konfeti', '--warna-topik', '--warna-tokoh', '--tinggi-isi', '--n', '--lebar', '--tinggi']);
    const akar = document.createElement('div');
    pasangTema(akar);
    for (const m of css.matchAll(/var\((--[a-z-]+)\)/g)) {
      const nama = m[1]!;
      if (diisiPerElemen.has(nama)) continue;
      expect(akar.style.getPropertyValue(nama), `variabel ${nama} dipakai CSS tapi tidak ada di tema`).not.toBe('');
    }
  });
});
