// Tes pembangun kamus Jepang (tools/bangun-kamus-ja.mjs) dan berkas hasilnya public/data/kamus_ja.json:
// bentuk baris, bacaan kana dan romaji, kanji yang dipakai, penggabungan kata pelajaran dan JMdict, Mode Anak,
// serta pemeriksa yang menolak data rusak. Kamus dibangun dari materi `course_ja*.json` dan JMdict (dari luar repo).
import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  bacaKursusJa, bangunKamusJa, kanjiDari, kataPelajaran, MAKS_UKURAN_KAMUS_JA, periksaKamusJa,
} from '../../tools/bangun-kamus-ja.mjs';

/** Kursus kecil untuk tes: satu pelajaran dengan dua kata (satu dengan kanji, satu kana saja). */
const kursusUji = [{
  sections: [{
    units: [{
      lessons: [{
        exercises: [
          { type: 'info', title: 'Huruf baru', examples: [{ hz: 'あ', py: 'a', id: 'huruf hiragana' }] },
          { type: 'info', title: 'Kata baru', examples: [
            { hz: '学生', py: 'がくせい · gakusei', id: 'pelajar' },
            { hz: 'あい', py: 'ai', id: 'cinta' },
          ] },
        ],
      }],
    }],
  }],
}];

/** Sense JMdict kecil: arti Inggris dan penanda misc. */
const sense = (arti: string[], misc: string[] = []) => ({ misc, gloss: arti.map((text) => ({ lang: 'eng', text })) });
/** Entri JMdict kecil (satu bentuk tulisan dan satu bacaan). */
const entri = (id: string, kanji: string | null, kana: string, arti: string[], common = true, misc: string[] = []) => ({
  id,
  kanji: kanji === null ? [] : [{ common, text: kanji, tags: [] }],
  kana: [{ common, text: kana, tags: [], appliesToKanji: ['*'] }],
  sense: [sense(arti, misc)],
});
/** JMdict uji: umum (common) dan tidak umum, serta satu entri kasar. */
const jmdictUji = {
  words: [
    entri('1', '学生', 'がくせい', ['student']),
    entri('2', '病院', 'びょういん', ['hospital']),
    entri('3', '稀少語', 'きしょうご', ['rare word'], false),
    entri('4', null, 'ばか', ['idiot'], true, ['vulg']),
  ],
};

describe('kanjiDari', () => {
  it('mengambil kanji unik sesuai urutan kemunculan, tanpa kana', () => {
    expect(kanjiDari('学生')).toBe('学生');
    expect(kanjiDari('日本語の勉強')).toBe('日本語勉強');
    expect(kanjiDari('学学')).toBe('学');
    expect(kanjiDari('あい')).toBe('');
  });
});

describe('kataPelajaran', () => {
  it('hanya mengambil contoh "Kata baru", dengan bacaan kana dan romaji dari kolom py', () => {
    const kata = kataPelajaran(kursusUji);
    expect(kata).toEqual([
      { tulisan: '学生', kana: 'がくせい', romaji: 'gakusei', idn: 'pelajar' },
      { tulisan: 'あい', kana: 'あい', romaji: 'ai', idn: 'cinta' },
    ]);
  });

  it('kata yang punya kanji tapi tanpa bacaan kana menggagalkan pembangunan (bukan diam-diam salah)', () => {
    const rusak = [{ sections: [{ units: [{ lessons: [{ exercises: [{ type: 'info', title: 'Kata baru', examples: [{ hz: '学生', py: 'gakusei', id: 'pelajar' }] }] }] }] }] }];
    expect(() => kataPelajaran(rusak)).toThrow(/kana/);
  });
});

describe('bangunKamusJa', () => {
  const kamus = bangunKamusJa({ jmdict: jmdictUji, kursus: kursusUji });

  it('berbentuk format 1 dengan baris [tulisan, kana, romaji, kanji, idn, en, anak]', () => {
    expect(kamus.format).toBe(1);
    for (const b of kamus.kata) {
      expect(b).toHaveLength(7);
      expect(b[6] === 0 || b[6] === 1).toBe(true);
    }
  });

  it('kata pelajaran kanji: kana, romaji, kanji yang dipakai, arti Indonesia, dan arti Inggris dari JMdict', () => {
    expect(kamus.kata[0]).toEqual(['学生', 'がくせい', 'gakusei', '学生', 'pelajar', 'student', 1]);
  });

  it('kata pelajaran kana saja: bacaan kana sama dengan tulisannya, tanpa kanji', () => {
    expect(kamus.kata[1]).toEqual(['あい', 'あい', 'ai', '', 'cinta', '', 1]);
  });

  it('kata umum dari JMdict ikut (bacaan kana dari kana, romaji dibuat dari kana), kata tidak umum tidak ikut', () => {
    const hospital = kamus.kata.find((b) => b[0] === '病院');
    expect(hospital).toEqual(['病院', 'びょういん', 'byouin', '病院', '', 'hospital', 1]);
    expect(kamus.kata.some((b) => b[0] === '稀少語')).toBe(false);
  });

  it('kata JMdict yang memuat kata kasar (vulg) ditandai tidak boleh di Mode Anak', () => {
    const kasar = kamus.kata.find((b) => b[1] === 'ばか');
    expect(kasar?.[6]).toBe(0);
  });

  it('makna kasar atau slang tidak dimuat sebagai arti Inggris; kata dengan makna biasa tetap boleh di Mode Anak', () => {
    const campur = { words: [{ id: '5', kanji: [{ common: true, text: '犬', tags: [] }], kana: [{ common: true, text: 'いぬ', tags: [], appliesToKanji: ['*'] }],
      sense: [sense(['dog']), sense(['loser, asshole'], ['sl'])] }] };
    const [b] = bangunKamusJa({ jmdict: campur, kursus: [] }).kata;
    expect(b).toEqual(['犬', 'いぬ', 'inu', '犬', '', 'dog', 1]);
  });

  it('kata pelajaran yang juga ada di JMdict tidak diulang; arti Inggrisnya dipakai di baris pelajaran', () => {
    expect(kamus.kata.filter((b) => b[0] === '学生')).toHaveLength(1);
  });

  it('urutan: kata pelajaran dulu menurut urutan materi, lalu JMdict menurut urutan asalnya', () => {
    expect(kamus.kata.map((b) => b[0])).toEqual(['学生', 'あい', '病院', 'ばか']);
  });

  it('kata pelajaran yang muncul berulang digabung: arti Indonesia unik, tanpa baris ganda', () => {
    const dua = bangunKamusJa({
      jmdict: { words: [] },
      kursus: [{ sections: [{ units: [{ lessons: [{ exercises: [{ type: 'info', title: 'Kata baru', examples: [
        { hz: 'あい', py: 'ai', id: 'cinta' }, { hz: 'あい', py: 'ai', id: 'cinta' }, { hz: 'あい', py: 'ai', id: 'kasih' },
      ] }] }] }] }] }],
    });
    expect(dua.kata).toEqual([['あい', 'あい', 'ai', '', 'cinta; kasih', '', 1]]);
  });

  it('arti Inggris panjang dipotong supaya berkas tetap kecil', () => {
    const panjang = { words: [entri('9', '長い', 'ながい', Array.from({ length: 30 }, (_, i) => `meaning number ${i}`))] };
    const [b] = bangunKamusJa({ jmdict: panjang, kursus: [] }).kata;
    expect(b![5].length).toBeLessThanOrEqual(120);
  });
});

describe('periksaKamusJa', () => {
  const baik = bangunKamusJa({ jmdict: jmdictUji, kursus: kursusUji });

  it('data hasil bangunan lolos pemeriksa', () => {
    expect(periksaKamusJa(baik, { kursus: kursusUji })).toEqual([]);
  });

  it('kata tanpa bacaan kana ditolak', () => {
    const rusak = { format: 1, kata: [['学生', '', 'gakusei', '学生', 'pelajar', '', 1]] };
    expect(periksaKamusJa(rusak, { kursus: [] }).join('\n')).toMatch(/kana/);
  });

  it('kanji yang tidak sesuai tulisan ditolak', () => {
    const rusak = { format: 1, kata: [['学生', 'がくせい', 'gakusei', '先', 'pelajar', '', 1]] };
    expect(periksaKamusJa(rusak, { kursus: [] }).join('\n')).toMatch(/kanji/);
  });

  it('kata pelajaran yang hilang dari data ditolak', () => {
    const tanpaPelajaran = { format: 1, kata: baik.kata.filter((b) => b[0] !== 'あい') };
    expect(periksaKamusJa(tanpaPelajaran, { kursus: kursusUji }).join('\n')).toMatch(/pelajaran/);
  });

  it('format lain, anak selain 0/1, dan ukuran melewati batas ditolak', () => {
    expect(periksaKamusJa({ format: 2, kata: baik.kata }, { kursus: [] }).length).toBeGreaterThan(0);
    expect(periksaKamusJa({ format: 1, kata: [['あい', 'あい', 'ai', '', 'cinta', '', 2]] }, { kursus: [] }).length).toBeGreaterThan(0);
    expect(periksaKamusJa(baik, { kursus: [], ukuranByte: MAKS_UKURAN_KAMUS_JA + 1 }).join('\n')).toMatch(/ukuran/);
  });
});

describe('berkas nyata public/data/kamus_ja.json', () => {
  const folder = path.join(process.cwd(), 'public', 'data');
  /** Isi berkas hasil bangunan dan materi Jepang yang dipakai untuk memeriksanya (dibaca tiap tes). */
  const muat = () => {
    const teks = fs.readFileSync(path.join(folder, 'kamus_ja.json'), 'utf8');
    return { teks, data: JSON.parse(teks) as { format: number; kata: [string, string, string, string, string, string, 0 | 1][] }, kursus: bacaKursusJa(folder) };
  };

  it('lolos pemeriksa terhadap seluruh materi Jepang dan di bawah 3 MB', () => {
    const { teks, data, kursus } = muat();
    expect(periksaKamusJa(data, { kursus, ukuranByte: Buffer.byteLength(teks) })).toEqual([]);
    expect(Buffer.byteLength(teks)).toBeLessThan(MAKS_UKURAN_KAMUS_JA);
  });

  it('memuat semua kata pelajaran (sekitar 6.000) dan sebagian besar kata JMdict umum', () => {
    const { data, kursus } = muat();
    const pelajaran = kataPelajaran(kursus);
    const kunci = new Set(pelajaran.map((k) => `${k.tulisan}|${k.kana}`));
    expect(kunci.size).toBeGreaterThan(5900);
    expect(data.kata.length).toBeGreaterThan(kunci.size + 10000);
  });

  it('setiap baris punya bacaan kana dan romaji, dan kanji yang dipakai sesuai tulisannya', () => {
    const { data } = muat();
    for (const [tulisan, kana, romaji, kanji] of data.kata) {
      expect(kana, tulisan).toMatch(/^[\u3041-\u3096\u30a1-\u30fa\u30fc]+$/);
      expect(romaji, tulisan).toMatch(/^[a-z'][a-z' ]*$/);
      expect(kanji, tulisan).toBe(kanjiDari(tulisan));
    }
  });

  it('kata 学生 dan contoh kata kana, dan ada kata yang disembunyikan di Mode Anak', () => {
    const { data } = muat();
    expect(data.kata.find((b) => b[0] === '学生')).toEqual(['学生', 'がくせい', 'gakusei', '学生', 'pelajar', expect.any(String), 1]);
    expect(data.kata.some((b) => b[6] === 0)).toBe(true);
  });
});
