// Tes tabel konversi kana ke romaji dan penilaian jawaban ketik bahasa Jepang.
import { describe, expect, it } from 'vitest';
import { adaKana, cocokKetikan, keHiragana, keRomaji, romajiKalimat } from './kana.util.mjs';

describe('keRomaji', () => {
  it('huruf dasar, dakuten, gabungan, っ, ー, dan ん sebelum vokal', () => {
    const pasangan: [string, string][] = [
      ['あいうえお', 'aiueo'], ['しちつふじ', 'shichitsufuji'], ['がざだばぱ', 'gazadabapa'],
      ['きゃしゅちょじゃりょ', 'kyashuchojaryo'], ['きって', 'kitte'], ['まっちゃ', 'matcha'],
      ['コーヒー', 'koohii'], ['パーティー', 'paatii'], ['ファミリー', 'famirii'],
      ['きんえん', "kin'en"], ['こんや', "kon'ya"], ['がっこう', 'gakkou'],
    ];
    for (const [kana, romaji] of pasangan) expect(keRomaji(kana), kana).toBe(romaji);
  });

  it('partikel dan salam yang dibaca lain di kalimat', () => {
    expect(romajiKalimat(['わたし', 'は', 'がくせい', 'です'])).toBe('watashi wa gakusei desu');
    expect(romajiKalimat(['ほん', 'を', 'よみます'])).toBe('hon o yomimasu');
    expect(romajiKalimat(['うち', 'へ', 'かえります'])).toBe('uchi e kaerimasu');
    expect(romajiKalimat(['こんにちは'])).toBe('konnichiwa');
    expect(romajiKalimat(['は'])).toBe('ha'); // satu huruf saja bukan partikel
  });

  it('katakana ke hiragana dan mengenali kana', () => {
    expect(keHiragana('アンディ')).toBe('あんでぃ');
    expect([adaKana('いえ'), adaKana('ア'), adaKana('日本'), adaKana('abc')]).toEqual([true, true, false, false]);
  });
});

describe('cocokKetikan', () => {
  it('menerima kana, katakana, dan romaji termasuk ejaan lain', () => {
    for (const isian of ['がくせい', 'ガクセイ', 'gakusei', ' GakuSei。']) expect(cocokKetikan(isian, ['がくせい']), isian).toBe(true);
    for (const isian of ['shi', 'si']) expect(cocokKetikan(isian, ['shi'])).toBe(true);
    expect(cocokKetikan('tuki', ['つき'])).toBe(true);
    expect(cocokKetikan('huji', ['ふじ'])).toBe(true);
    expect(cocokKetikan('tōkyō', ['とうきょう'])).toBe(true);
    expect(cocokKetikan('paatii', ['パーティー'])).toBe(true);
    expect(cocokKetikan('学生', ['がくせい', '学生'])).toBe(true);
  });

  it('menolak yang salah, kosong, atau beda panjang bunyi', () => {
    expect(cocokKetikan('obasan', ['おばあさん'])).toBe(false);
    expect(cocokKetikan('chi', ['shi'])).toBe(false);
    expect(cocokKetikan('', ['あ'])).toBe(false);
    expect(cocokKetikan('。', ['あ'])).toBe(false);
  });
});
