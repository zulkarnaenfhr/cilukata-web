// Tes isi tabel pinyin (public/data/pinyin.json): ukuran kecil, bentuk benar, tiap aksara satu bacaan,
// dan semua aksara di soal bicara serta nama-nama contoh punya bacaan.
import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { periksaPinyin } from '@base/entity/pinyin-table.model';
import { materiNyata, pinyinNyataMentah, semuaSoal, tabelPinyinNyata } from '@base/helper/testing/materi.testing';
import { susunTabel } from '../../tools/bangun-pinyin.mjs';

describe('tabel pinyin', () => {
  it('berkasnya kecil (kurang dari 100 KB) dan bentuknya benar', () => {
    const ukuran = fs.statSync(path.join(process.cwd(), 'public', 'data', 'pinyin.json')).size;
    expect(ukuran).toBeLessThan(100 * 1024);
    const data = periksaPinyin(pinyinNyataMentah());
    expect(Object.keys(data.suku).length).toBeGreaterThan(1000);
  });

  it('memuat ribuan aksara dan tiap aksara hanya muncul sekali', () => {
    const semua = Object.values(periksaPinyin(pinyinNyataMentah()).suku).join('');
    expect([...semua].length).toBeGreaterThan(9000);
    expect(new Set(semua).size).toBe([...semua].length);
  });

  it('aksara umum punya bacaan yang benar', () => {
    const t = tabelPinyinNyata();
    expect(t.nada('你')).toBe('nǐ');
    expect(t.nada('好')).toBe('hǎo');
    expect(t.polos('女')).toBe('nu');
    expect(t.teks('李明')).toBe('lǐmíng');
  });

  it('semua aksara Hanzi di soal bicara kursus Mandarin ada di tabel', () => {
    const t = tabelPinyinNyata();
    const hilang = new Set<string>();
    for (const e of semuaSoal(materiNyata('mandarin'))) {
      if (e.type !== 'speak') continue;
      for (const a of e.question ?? '') if (/[\u3400-\u9fff]/.test(a) && t.polos(a) === undefined) hilang.add(a);
    }
    expect([...hilang]).toEqual([]);
  });
});

describe('susunTabel (skrip bangun-pinyin)', () => {
  it('memakai bacaan pertama, mengelompokkan per suku kata, dan melewati baris yang tidak masuk akal', () => {
    const t = susunTabel(['了\tle, liǎo', '好\thǎo', '龘\t', 'ab\tx', '⺀\t？', 'x\tfoo', '女\tnǚ']);
    expect(t).toEqual({ hǎo: '好', le: '了', nǚ: '女' });
  });
  it('bacaan yang sama digabung dan diurutkan', () => {
    expect(susunTabel(['再\tzài', '在\tzài'])).toEqual({ zài: '再在' });
  });
});
