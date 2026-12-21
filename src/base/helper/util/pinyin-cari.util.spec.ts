// Tes pengolah pinyin untuk pencarian kamus (padanan `Pinyin` di HanziDB.swift).
import { describe, expect, it } from 'vitest';
import { nada, polos } from './pinyin-cari.util';

describe('polos', () => {
  it('huruf saja tanpa nada, angka, spasi, atau apostrof; ü menjadi v', () => {
    expect(polos('xué sheng')).toBe('xuesheng');
    expect(polos('Xue2Sheng')).toBe('xuesheng');
    expect(polos('nǚ ér')).toBe('nver');
    expect(polos('lü4')).toBe('lv');
    expect(polos('terima kasih!')).toBe('terimakasih');
    expect(polos('学生')).toBe('');
  });
});

describe('nada', () => {
  it('membaca tanda nada atau angka 1 sampai 4 berurutan', () => {
    expect(nada('xuéshēng')).toEqual([2, 1]);
    expect(nada('xue2sheng')).toEqual([2]);
    expect(nada('nǐ hǎo')).toEqual([3, 3]);
    expect(nada('ni5hao')).toEqual([]);
  });
});
