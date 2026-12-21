// Tes Mode Anak untuk kamus Jepang: kata yang ditandai tidak pantas disembunyikan, baik karena tandanya di data
// maupun karena teksnya cocok dengan daftar saring yang sudah ada (content-filter).
import { describe, expect, it } from 'vitest';
import type { EntriKataJepang } from '@base/entity/kamus-jepang.model';
import { layakAnakJepang, saringAnakJepang } from './kamus-jepang.service';

const kata = (tulisan: string, kana: string, romaji: string, idn: string, en: string, anak = true): EntriKataJepang => ({
  tulisan, kana, romaji, kanji: '', idn, en, anak,
});

describe('layakAnakJepang', () => {
  it('kata biasa boleh di Mode Anak', () => {
    expect(layakAnakJepang(kata('学生', 'がくせい', 'gakusei', 'pelajar', 'student'))).toBe(true);
  });

  it('kata yang ditandai tidak boleh di Mode Anak disembunyikan', () => {
    expect(layakAnakJepang(kata('ばか', 'ばか', 'baka', '', 'idiot', false))).toBe(false);
  });

  it('kata yang memuat kata pemicu dari daftar saring (kana, atau arti Inggris) disembunyikan', () => {
    expect(layakAnakJepang(kata('ビール', 'ビール', 'biiru', 'bir', ''))).toBe(false);
    expect(layakAnakJepang(kata('ワイン', 'ワイン', 'wain', '', 'wine'))).toBe(false);
  });

  it('saringAnakJepang membuang kata yang tidak layak dan mempertahankan urutannya', () => {
    const hasil = saringAnakJepang([
      kata('学生', 'がくせい', 'gakusei', 'pelajar', 'student'),
      kata('ビール', 'ビール', 'biiru', 'bir', ''),
      kata('先生', 'せんせい', 'sensei', 'guru', 'teacher'),
    ]);
    expect(hasil.map((e) => e.tulisan)).toEqual(['学生', '先生']);
  });
});
