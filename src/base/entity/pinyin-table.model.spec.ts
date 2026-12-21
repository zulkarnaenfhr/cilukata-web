// Tes tabel pinyin: pencarian bacaan, penghapusan nada, dan pemeriksaan bentuk berkas.
import { describe, expect, it } from 'vitest';
import { PinyinTable, periksaPinyin, tanpaNada } from './pinyin-table.model';

describe('tanpaNada', () => {
  it('membuang tanda nada dan titik di atas huruf', () => {
    expect(tanpaNada('nǐ')).toBe('ni');
    expect(tanpaNada('nǚ')).toBe('nu');
    expect(tanpaNada('Lǜ')).toBe('lu');
    expect(tanpaNada('zhōng')).toBe('zhong');
  });
  it('hanya menyisakan huruf', () => {
    expect(tanpaNada("xi'an 5!")).toBe('xian');
  });
});

describe('PinyinTable', () => {
  const tabel = new PinyinTable({ nǐ: '你', hǎo: '好', zhōng: '中钟', nǚ: '女' });

  it('mengembalikan bacaan ber-nada dan tanpa nada satu aksara', () => {
    expect(tabel.nada('你')).toBe('nǐ');
    expect(tabel.polos('你')).toBe('ni');
    expect(tabel.polos('钟')).toBe('zhong');
    expect(tabel.polos('女')).toBe('nu');
    expect(tabel.ukuran).toBe(5);
  });

  it('aksara yang tidak ada mengembalikan undefined', () => {
    expect(tabel.nada('龘')).toBeUndefined();
    expect(tabel.polos('a')).toBeUndefined();
  });

  it('menulis pinyin teks tanpa spasi; aksara tak dikenal dipakai apa adanya', () => {
    expect(tabel.teks('你好')).toBe('nǐhǎo');
    expect(tabel.teks('你龘')).toBe('nǐ龘');
    expect(tabel.teks('')).toBe('');
  });

  it('tabel kosong boleh dipakai', () => {
    expect(new PinyinTable().teks('你')).toBe('你');
  });
});

describe('periksaPinyin', () => {
  it('menerima bentuk yang benar', () => {
    expect(periksaPinyin({ versi: 1, suku: { nǐ: '你' } }).suku['nǐ']).toBe('你');
  });
  it('menolak bentuk yang salah', () => {
    for (const rusak of [null, 5, [], { versi: 2, suku: {} }, { versi: 1 }, { versi: 1, suku: [] }, { versi: 1, suku: { a: 3 } }, { versi: 1, suku: { a: '' } }]) {
      expect(() => periksaPinyin(rusak)).toThrow(/Tabel pinyin tidak valid/);
    }
  });
});
