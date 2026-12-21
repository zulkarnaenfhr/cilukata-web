// Tes pembeda kata dan kalimat: cocok dengan `VocabReview.isWord` iOS.
import { describe, expect, it } from 'vitest';
import acuan from '@tests/data/acuan-fase2.json';
import { idKata, isWord, kataDariContoh } from './kata.util';

describe('isWord', () => {
  it('sama dengan keluaran Swift asli, untuk kursus Mandarin dan Inggris', () => {
    for (const [teks, zh, en] of acuan.kata as [string, boolean, boolean][]) {
      expect([teks, isWord(teks, false), isWord(teks, true)]).toEqual([teks, zh, en]);
    }
  });

  it('contoh tanpa arti atau kalimat tidak jadi kata; kunci memakai kata dan pinyin', () => {
    expect(kataDariContoh({ hz: '你好', py: 'nǐ hǎo', id: 'halo' }, false)).toEqual({ word: '你好', py: 'nǐ hǎo', meaning: 'halo' });
    expect(kataDariContoh({ hz: '你好', py: 'nǐ hǎo' }, false)).toBeNull();
    expect(kataDariContoh({ hz: '你好！', id: 'halo' }, false)).toBeNull();
    expect(kataDariContoh({ hz: 'cat', id: 'kucing' }, true)).toEqual({ word: 'cat', py: '', meaning: 'kucing' });
    expect(idKata('好', 'hǎo')).toBe('好|hǎo');
  });
});
