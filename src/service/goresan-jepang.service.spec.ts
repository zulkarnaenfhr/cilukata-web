// Tes layanan goresan Jepang memakai data nyata (public/data/goresan_ja.json): goresan dan keterangan aksara,
// aksara tanpa data, dan Mode Anak yang membuang aksara berpemicu daftar saring.
import type { BerkasGoresanJa } from '@base/entity/goresan-ja.model';
import { berkasMateri } from '@base/helper/testing/materi.testing';
import { describe, expect, it } from 'vitest';
import { ContentFilter } from './content-filter.service';
import { GoresanJepang } from './goresan-jepang.service';

const berkas = berkasMateri('goresan_ja.json') as BerkasGoresanJa;

describe('GoresanJepang', () => {
  it('goresan あ: tiga goresan, tiap goresan punya bentuk dan garis tengah dalam kotak 1024', () => {
    const data = new GoresanJepang(berkas, false).strokes('あ')!;
    expect(data.medians).toHaveLength(3);
    expect(data.outlines).toHaveLength(3);
    expect(data.outlines[0]!.startsWith('M')).toBe(true);
    for (const garis of data.medians) {
      for (const t of garis) expect(t.x >= 0 && t.x <= 1024 && t.y >= 0 && t.y <= 1024).toBe(true);
    }
  });

  it('goresan 日: empat goresan; keterangan kanji tanpa bacaan kana', () => {
    const db = new GoresanJepang(berkas, false);
    expect(db.strokes('日')!.medians).toHaveLength(4);
    expect(db.info('日')).toMatchObject({ ch: '日', py: '', strokeCount: 4 });
  });

  it('keterangan kana memberi bacaan romaji dan jumlah goresan', () => {
    expect(new GoresanJepang(berkas, false).info('あ')).toMatchObject({ ch: 'あ', py: 'a', strokeCount: 3 });
  });

  it('aksara tanpa data tidak punya goresan, keterangan, atau tanda berdata', () => {
    const db = new GoresanJepang(berkas, false);
    expect(db.strokes('龍')).toBeNull();
    expect(db.info('龍')).toBeNull();
    expect(db.berdata().has('龍')).toBe(false);
  });

  it('Mode Anak membuang aksara yang memuat pemicu daftar saring; mode dewasa tetap memakainya', () => {
    // 恋 (cinta) adalah pemicu daftar saring; data Jepang nyata tidak punya pemicu satu huruf, jadi dipakai data kecil.
    const kecil: BerkasGoresanJa = { format: 1, satuan: 'uji', huruf: { 'あ': [[0, 0, 10, 10]], '恋': [[0, 0, 10, 10]] } };
    expect(ContentFilter.hasTrigger('恋')).toBe(true);
    expect([...new GoresanJepang(kecil, false).berdata()].sort()).toEqual(['あ', '恋']);
    expect([...new GoresanJepang(kecil, true).berdata()]).toEqual(['あ']);
    expect(new GoresanJepang(kecil, true).strokes('恋')).toBeNull();
  });

  it('data nyata: Mode Anak tidak membuang kana dan kanji biasa', () => {
    const anak = new GoresanJepang(berkas, true).berdata();
    expect(anak.has('あ') && anak.has('日')).toBe(true);
    expect(anak.size).toBe(new GoresanJepang(berkas, false).berdata().size - [...new GoresanJepang(berkas, false).berdata()].filter((c) => ContentFilter.hasTrigger(c)).length);
  });
});
