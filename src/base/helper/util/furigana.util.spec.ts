// Tes pembaca furigana Jepang: kanji dengan bacaan kana di kurung siku, mis. 私[わたし]は学生[がくせい]です。
import { describe, expect, it } from 'vitest';
import { bacaanJepang, pecahFurigana, tulisanJepang } from './furigana.util';

describe('furigana Jepang', () => {
  it('tulisan membuang bacaan, bacaan membuang kanji', () => {
    expect(tulisanJepang('私[わたし]は学生[がくせい]です。')).toBe('私は学生です。');
    expect(bacaanJepang('私[わたし]は学生[がくせい]です。')).toBe('わたしはがくせいです。');
  });

  it('bacaan hanya mengganti kanji yang diberi kurung; kana di depan tetap', () => {
    expect(tulisanJepang('お仕事[しごと]は何[なん]ですか？')).toBe('お仕事は何ですか？');
    expect(bacaanJepang('お仕事[しごと]は何[なん]ですか？')).toBe('おしごとはなんですか？');
  });

  it('teks tanpa kurung dibiarkan apa adanya (kana dan katakana)', () => {
    expect(tulisanJepang('アンディです。')).toBe('アンディです。');
    expect(bacaanJepang('アンディです。')).toBe('アンディです。');
  });

  it('pecah menjadi bagian biasa dan bagian dengan bacaan', () => {
    expect(pecahFurigana('お仕事[しごと]は')).toEqual([
      { teks: 'お' },
      { teks: '仕事', baca: 'しごと' },
      { teks: 'は' },
    ]);
  });

  it('kurung kosong atau tanpa kanji bukan furigana', () => {
    expect(pecahFurigana('[abc]あ')).toEqual([{ teks: '[abc]あ' }]);
  });
});
