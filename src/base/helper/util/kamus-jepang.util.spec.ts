// Tes pencarian kamus Jepang: kana (hiragana dan katakana), romaji, kanji, arti Indonesia dan Inggris, urutan hasil,
// dan batas jumlah hasil.
import { describe, expect, it } from 'vitest';
import type { EntriKataJepang } from '@base/entity/kamus-jepang.model';
import { cariKataJepang, MAKS_HASIL_KAMUS_JEPANG } from './kamus-jepang.util';

/** Kata kecil untuk tes. */
const kata = (tulisan: string, kana: string, romaji: string, kanji: string, idn: string, en: string): EntriKataJepang => ({
  tulisan, kana, romaji, kanji, idn, en, anak: true,
});

const daftar: EntriKataJepang[] = [
  kata('学生', 'がくせい', 'gakusei', '学生', 'pelajar', 'student'),
  kata('大学', 'だいがく', 'daigaku', '大学', 'universitas', 'university'),
  kata('あい', 'あい', 'ai', '', 'cinta', ''),
  kata('あいさつ', 'あいさつ', 'aisatsu', '挨拶', 'salam', 'greeting'),
  kata('コーヒー', 'コーヒー', 'koohii', '', 'kopi', 'coffee'),
];

describe('cariKataJepang', () => {
  it('kunci kosong tidak menghasilkan apa pun', () => {
    expect(cariKataJepang(daftar, '   ')).toEqual({ hasil: [], jumlah: 0 });
  });

  it('kana hiragana dan katakana sama-sama ketemu (katakana dibaca sebagai hiragana)', () => {
    expect(cariKataJepang(daftar, 'がくせい').hasil.map((e) => e.tulisan)).toEqual(['学生']);
    expect(cariKataJepang(daftar, 'ガクセイ').hasil.map((e) => e.tulisan)).toEqual(['学生']);
    expect(cariKataJepang(daftar, 'こーひー').hasil.map((e) => e.tulisan)).toEqual(['コーヒー']);
  });

  it('romaji tidak peka huruf besar', () => {
    expect(cariKataJepang(daftar, 'gakusei').hasil[0]?.tulisan).toBe('学生');
    expect(cariKataJepang(daftar, 'GAKUSEI').hasil[0]?.tulisan).toBe('学生');
  });

  it('arti Indonesia dan Inggris ikut dicari', () => {
    expect(cariKataJepang(daftar, 'pelajar').hasil[0]?.tulisan).toBe('学生');
    expect(cariKataJepang(daftar, 'university').hasil[0]?.tulisan).toBe('大学');
  });

  it('kanji dicari di dalam tulisan: satu kanji menemukan semua kata yang memakainya', () => {
    expect(cariKataJepang(daftar, '学').hasil.map((e) => e.tulisan)).toEqual(['学生', '大学']);
  });

  it('kecocokan persis lebih dulu, lalu yang diawali, lalu yang memuat kata kunci', () => {
    // 'daigaku' hanya memuat 'ai' di tengah, jadi paling belakang.
    const { hasil } = cariKataJepang(daftar, 'ai');
    expect(hasil.map((e) => e.tulisan)).toEqual(['あい', 'あいさつ', '大学']);
  });

  it('hasil dibatasi, jumlah total tetap dilaporkan', () => {
    const banyak = Array.from({ length: MAKS_HASIL_KAMUS_JEPANG + 30 }, (_, i) => kata(`あ${i}`, `あ${i}`, `a${i}`, '', `arti ${i}`, ''));
    const { hasil, jumlah } = cariKataJepang(banyak, 'arti');
    expect(hasil).toHaveLength(MAKS_HASIL_KAMUS_JEPANG);
    expect(jumlah).toBe(MAKS_HASIL_KAMUS_JEPANG + 30);
  });

  it('kata yang tidak ada menghasilkan daftar kosong', () => {
    expect(cariKataJepang(daftar, 'zzqx')).toEqual({ hasil: [], jumlah: 0 });
  });
});
