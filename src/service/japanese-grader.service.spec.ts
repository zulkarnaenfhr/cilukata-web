// Tes penilai ucapan bahasa Jepang: dibandingkan per bunyi kana dengan tulisan, bacaan, dan cara tulis lain.
import { describe, expect, it } from 'vitest';
import { angkaKanji, nilaiJepang } from './japanese-grader.service';

const lulus = (didengar: string, ...sasaran: string[]): boolean => nilaiJepang([didengar], sasaran).lulus;

describe('nilaiJepang', () => {
  it('menerima tulisan, bacaan kana, katakana, romaji, dan cara tulis lain', () => {
    const sasaran = ['私は学生です。', 'わたしはがくせいです'];
    for (const h of ['私は学生です', 'わたしは がくせいです。', 'ワタシハガクセイデス', 'watashi ha gakusei desu', 'わたしわがくせえです'])
      expect(lulus(h, ...sasaran), h).toBe(true);
    expect(lulus('今日は', 'こんにちは', '今日は')).toBe(true);
  });

  it('angka yang ditulis pengenal sebagai digit dicocokkan dengan kanji', () => {
    expect([angkaKanji(3), angkaKanji(10), angkaKanji(25), angkaKanji(300), angkaKanji(12000)]).toEqual(['三', '十', '二十五', '三百', '一万二千']);
    expect(lulus('3時です', '三時です', 'さんじです')).toBe(true);
  });

  it('menolak ucapan lain, kosong, atau jauh lebih panjang', () => {
    expect(lulus('いえ', 'いぬ')).toBe(false);
    expect(lulus('ねつ', 'ねこ')).toBe(false);
    expect(lulus('', 'ねこ')).toBe(false);
    expect(nilaiJepang([], ['ねこ'])).toEqual({ lulus: false, terbaik: '' });
    expect(lulus('ねこといぬとさかなとはな', 'ねこ')).toBe(false);
  });

  it('memilih transkripsi terbaik dari beberapa alternatif', () => {
    expect(nilaiJepang(['ねつ', '猫', 'ねこ'], ['ねこ', '猫'])).toEqual({ lulus: true, terbaik: '猫' });
  });
});
