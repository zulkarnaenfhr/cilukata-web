// @vitest-environment node
// Tes skrip tools/bangun-goresan-ja.mjs dan berkas hasilnya public/data/goresan_ja.json: pembacaan path KanjiVG
// (perintah relatif dan mutlak), garis tengah dalam kotak 1024, jumlah goresan yang sama dengan jumlah path di SVG,
// cakupan semua kana dan kanji pelajaran, dan ukuran berkas. Dua SVG contoh (あ dan 日) disalin ke tests/data/kanjivg.
import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  adaAksaraJepang, ambilPathSvg, aksaraPelajaranJepang, bangunGoresanJa, hitungPathSvg, LANGKAH, MAKS_UKURAN_GORESAN_JA,
  medianGoresan, namaBerkas, periksaGoresanJa, titikPath,
} from '../../tools/bangun-goresan-ja.mjs';

const AKAR = process.cwd();
const FOLDER_DATA = path.join(AKAR, 'public', 'data');
const FOLDER_CONTOH = path.join(AKAR, 'tests', 'data', 'kanjivg');

interface BerkasGoresan { format: number; satuan: string; huruf: Record<string, number[][]> }
const berkas = (): { teks: string; data: BerkasGoresan } => {
  const teks = fs.readFileSync(path.join(FOLDER_DATA, 'goresan_ja.json'), 'utf8');
  return { teks, data: JSON.parse(teks) as BerkasGoresan };
};
const svgContoh = (ch: string): string => fs.readFileSync(path.join(FOLDER_CONTOH, namaBerkas(ch)), 'utf8');

describe('membaca path KanjiVG', () => {
  it('perintah mutlak dan relatif menghasilkan titik yang sama', () => {
    const mutlak = titikPath('M10 10C20 10 30 20 30 30L40 30');
    const relatif = titikPath('m10 10c10 0 20 10 20 20l10 0');
    expect(relatif.at(-1)).toEqual(mutlak.at(-1));
    expect(mutlak.at(-1)).toEqual({ x: 40, y: 30 });
  });

  it('angka tanpa pemisah seperti 1.5.5 dan 0-0.16 dibaca sebagai dua angka', () => {
    expect(titikPath('M1.5.5L0-0.16')).toEqual([{ x: 1.5, y: 0.5 }, { x: 0, y: -0.16 }]);
  });

  it('S dan T memantulkan titik kontrol sebelumnya; H dan V hanya satu sumbu', () => {
    const titik = titikPath('M0 0C0 10 10 10 10 0S20 -10 20 0H30V5');
    expect(titik.at(-1)).toEqual({ x: 30, y: 5 });
    expect(titik.find((t) => t.x === 20 && t.y === 0)).toBeDefined();
    expect(() => titikPath('M0 0A5 5 0 0 1 10 0')).toThrow(/belum didukung/);
  });

  it('median berjarak tetap dalam kotak 1024 dengan y ke bawah, dari garis KanjiVG yang diskalakan', () => {
    const median = medianGoresan('M31.5,24.5c1.12,1.12,1.74,2.75,1.74,4.75c0,1.6-0.16,38.11-0.09,53.5');
    expect(median.length % 2).toBe(0);
    expect([median[0], median[1]]).toEqual([Math.round(31.5 * 1024 / 109), Math.round(24.5 * 1024 / 109)]);
    const panjang = Math.hypot(median[2]! - median[0]!, median[3]! - median[1]!);
    expect(panjang).toBeLessThanOrEqual(LANGKAH * 1.5);
    expect(median.every((v) => v >= 0 && v <= 1024)).toBe(true);
  });
});

describe('jumlah goresan dan isi berkas', () => {
  it('SVG contoh punya satu elemen path per goresan (あ 3 goresan, 日 4 goresan)', () => {
    expect(hitungPathSvg(svgContoh('あ'))).toBe(3);
    expect(ambilPathSvg(svgContoh('日'))).toHaveLength(4);
  });

  it('goresan あ dan 日 di berkas sama jumlahnya dengan path di SVG, dan tiap goresan punya titik', () => {
    const { data } = berkas();
    expect(data.huruf['あ']).toHaveLength(hitungPathSvg(svgContoh('あ')));
    expect(data.huruf['日']).toHaveLength(hitungPathSvg(svgContoh('日')));
    for (const ch of ['あ', '日']) {
      for (const g of data.huruf[ch]!) expect(g.length).toBeGreaterThanOrEqual(4);
    }
  });

  it('periksa lolos untuk berkas asli dengan folder SVG contoh, dan menolak jumlah goresan yang tidak cocok', () => {
    const { data } = berkas();
    const contoh = { format: data.format, satuan: data.satuan, huruf: { 'あ': data.huruf['あ']!, '日': data.huruf['日']! } };
    const salah = { ...contoh, huruf: { ...contoh.huruf, '日': contoh.huruf['日']!.slice(1) } };
    expect(periksaGoresanJa(contoh, { folderSvg: FOLDER_CONTOH, aksara: ['あ', '日'] })).toEqual([]);
    expect(periksaGoresanJa(salah, { folderSvg: FOLDER_CONTOH })).toEqual(['日: 3 goresan, SVG punya 4 path']);
  });

  it('bangunGoresanJa dari folder contoh menulis data untuk aksara yang diminta, dan melapor aksara tanpa berkas', () => {
    const { data, galat } = bangunGoresanJa(FOLDER_CONTOH, ['あ', '日', '龍']);
    expect(Object.keys(data.huruf)).toEqual(['あ', '日']);
    expect(galat).toEqual([`龍: berkas SVG ${namaBerkas('龍')} tidak ada`]);
  });

  it('periksa menolak data rusak: koordinat di luar kotak, titik kurang, dan aksara pelajaran yang hilang', () => {
    const galat = periksaGoresanJa({ format: 1, satuan: '', huruf: { 'あ': [[0, 0, 5000, 0]], '日': [[1, 2]] } }, { aksara: ['あ', '日', '学'] });
    expect(galat.join('\n')).toMatch(/あ goresan 1: koordinat di luar kotak/);
    expect(galat.join('\n')).toMatch(/日 goresan 1: harus berisi minimal dua titik/);
    expect(galat.join('\n')).toMatch(/学: dipakai pelajaran tetapi tidak punya data goresan/);
  });
});

describe('berkas public/data/goresan_ja.json', () => {
  it('memuat semua kana dan kanji yang dipakai pelajaran Jepang, dan hanya itu', () => {
    const { data } = berkas();
    const dipakai = aksaraPelajaranJepang(FOLDER_DATA);
    expect(dipakai.length).toBeGreaterThan(1800);
    expect(dipakai.filter((c) => !data.huruf[c])).toEqual([]);
    expect(Object.keys(data.huruf).every((c) => adaAksaraJepang(c))).toBe(true);
    expect(Object.keys(data.huruf)).toHaveLength(dipakai.length);
  });

  it('ukuran total di bawah 3 MB dan lolos pemeriksa skrip (cakupan, bentuk, dan batas ukuran)', () => {
    const { teks, data } = berkas();
    expect(Buffer.byteLength(teks)).toBeLessThan(MAKS_UKURAN_GORESAN_JA);
    expect(periksaGoresanJa(data, { aksara: aksaraPelajaranJepang(FOLDER_DATA), ukuranByte: Buffer.byteLength(teks) })).toEqual([]);
  });

  it('keterangan satuan dan format sesuai skrip', () => {
    const { data } = berkas();
    expect(data.format).toBe(1);
    expect(data.satuan).toContain('1024');
  });
});
