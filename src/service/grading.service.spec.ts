// Tes penilaian jawaban (T5). Aturan sama dengan Course.swift; angka acuan dibuat oleh program Swift kecil
// yang menjalankan salinan kode Swift pada materi yang sama (lihat tests/data/acuan-swift.json).
import { createHash } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { ALL_LANGUAGES } from '@base/entity/app-language.model';
import { isGraded } from '@base/entity/course.model';
import {
  adapted,
  canBecomeReading,
  correctAnswerText,
  correctOption,
  hasCommonHanzi,
  isCorrectChoice,
  isCorrectHeard,
  isCorrectTiles,
  isMatch,
  normalizeTiles,
} from './grading.service';
import acuan from '@tests/data/acuan-swift.json';
import { materiNyata, semuaSoal, soal } from '@base/helper/testing/materi.testing';

describe('penilaian soal kecil (aturan)', () => {
  const pilihan = soal('choice', { options: ['halo', 'dadah', 'maaf'] });

  it('pilihan ganda: hanya opsi pertama di data yang benar', () => {
    expect(correctOption(pilihan)).toBe('halo');
    expect(isCorrectChoice(pilihan, 'halo')).toBe(true);
    expect(isCorrectChoice(pilihan, 'dadah')).toBe(false);
    expect(isCorrectChoice(pilihan, '')).toBe(false);
  });

  it('soal tanpa opsi tidak pernah benar', () => {
    expect(isCorrectChoice(soal('choice'), '')).toBe(false);
    expect(isCorrectChoice(soal('choice', { options: [] }), '')).toBe(false);
  });

  it('susun kalimat: spasi diabaikan, kosong dan tambahan salah, urutan menentukan', () => {
    const s = soal('build', { answer: ['Saya', 'mau', 'makan'], distractors: ['minum'] });
    expect(isCorrectTiles(s, ['Saya', 'mau', 'makan'])).toBe(true);
    expect(isCorrectTiles(s, ['Saya ', 'mau', ' makan'])).toBe(true);
    expect(isCorrectTiles(s, ['Saya', 'makan', 'mau'])).toBe(false);
    expect(isCorrectTiles(s, ['Saya', 'mau', 'makan', 'minum'])).toBe(false);
    expect(isCorrectTiles(s, [])).toBe(false);
    expect(isCorrectTiles(soal('build'), ['a'])).toBe(false);
    expect(normalizeTiles(['a b', ' c'])).toBe('abc');
  });

  it('pasangkan: hanya pasangan di data yang benar, silang salah', () => {
    const s = soal('match', { pairs: [['你', 'kamu'], ['我', 'saya'], ['他', 'dia']] });
    expect(isMatch(s, '你', 'kamu')).toBe(true);
    expect(isMatch(s, '你', 'saya')).toBe(false);
    expect(isMatch(s, 'kamu', '你')).toBe(false);
    expect(isMatch(soal('match'), 'a', 'b')).toBe(false);
    // Pasangan yang bukan dua isi tidak pernah cocok.
    expect(isMatch(soal('match', { pairs: [['a']] }), 'a', 'a')).toBe(false);
  });

  it('soal bicara: penilai disuntikkan; jenis lain dan tanpa target selalu salah', () => {
    const sama = (heard: readonly string[], target: string): boolean => heard.some((h) => h.includes(target));
    const s = soal('speak', { question: '你好' });
    expect(isCorrectHeard(s, ['嗯，你好。'], sama)).toBe(true);
    expect(isCorrectHeard(s, ['啊'], sama)).toBe(false);
    expect(isCorrectHeard(s, [], sama)).toBe(false);
    expect(isCorrectHeard(soal('choice', { question: '你好' }), ['你好'], sama)).toBe(false);
    expect(isCorrectHeard(soal('speak'), ['你好'], () => true)).toBe(false);
  });

  it('teks jawaban benar untuk tiap jenis', () => {
    expect(correctAnswerText(soal('choice', { options: ['halo', 'x'], optionsSub: ['ni hao', 'y'] }))).toBe('halo · ni hao');
    expect(correctAnswerText(soal('listen', { options: ['halo'] }))).toBe('halo');
    expect(correctAnswerText(soal('speak', { question: '你好', questionSub: 'nǐ hǎo' }))).toBe('你好 · nǐ hǎo');
    expect(correctAnswerText(soal('build', { answer: ['我', '爱', '你'] }))).toBe('我爱你');
    expect(correctAnswerText(soal('build', { answer: ['I', 'love', 'you'] }))).toBe('I love you');
    expect(correctAnswerText(soal('match'))).toBe('');
    expect(correctAnswerText(soal('info'))).toBe('');
  });

  it('hasCommonHanzi hanya menghitung U+4E00 sampai U+9FFF', () => {
    expect(hasCommonHanzi('abc 你')).toBe(true);
    expect(hasCommonHanzi('abc nǐ')).toBe(false);
    expect(hasCommonHanzi('㐀')).toBe(false); // U+3400 (perluasan A) tidak ikut, sama dengan Swift
  });
});

describe('adapted dan canBecomeReading (aturan)', () => {
  const dengar = soal('listen', { prompt: 'Apa artinya?', audio: '你好', options: ['halo', 'dadah'], explanation: 'sapaan', key: 'zh:abc' });

  it('tanpa penonaktifan soal tidak berubah (objek yang sama)', () => {
    expect(adapted(dengar, false, false)).toBe(dengar);
    expect(adapted(soal('choice'), true, true)).not.toBeNull();
  });

  it('soal bicara dilewati hanya saat bicara mati', () => {
    const b = soal('speak', { question: '你好' });
    expect(adapted(b, false, true)).toBeNull();
    expect(adapted(b, true, false)).toBe(b);
  });

  it('soal dengar menjadi soal baca dengan key dan jawaban yang sama', () => {
    const r = adapted(dengar, true, false)!;
    expect(r.type).toBe('choice');
    expect(r.prompt).toBe('Apa arti kalimat ini?');
    expect(r.question).toBe('你好');
    expect(r.audio).toBe('你好');
    expect(correctOption(r)).toBe('halo');
    expect(r.key).toBe('zh:abc');
    expect(r.explanation).toBe('sapaan');
    expect(r.optionsSub).toBeUndefined();
  });

  it('soal dengar yang tidak bisa dibaca dilewati', () => {
    expect(adapted(soal('listen', { prompt: 'Pilih', audio: '你好', options: ['a', 'b'] }), true, false)).toBeNull();
    expect(adapted(soal('listen', { prompt: 'Apa artinya?', audio: '你好', options: ['你好', 'b'] }), true, false)).toBeNull();
    expect(adapted(soal('listen', { prompt: 'Apa artinya?', audio: '你好', options: ['a', 'b'], optionsSub: ['x', 'y'] }), true, false)).toBeNull();
    expect(adapted(soal('listen', { prompt: 'Apa artinya?', options: ['a', 'b'] }), true, false)).toBeNull();
  });

  it('canBecomeReading mengikuti syarat Swift', () => {
    expect(canBecomeReading(dengar)).toBe(true);
    expect(canBecomeReading(soal('choice', { prompt: 'artinya', options: ['a'] }))).toBe(false);
  });
});

describe('semua soal materi nyata', () => {
  for (const bahasa of ALL_LANGUAGES) {
    it(`${bahasa}: setiap soal bisa dijawab dan dinilai benar/salah dengan tepat`, () => {
      let diperiksa = 0;
      for (const e of semuaSoal(materiNyata(bahasa))) {
        diperiksa++;
        switch (e.type) {
          case 'choice':
          case 'listen': {
            const opsi = e.options ?? [];
            expect(opsi.length).toBeGreaterThanOrEqual(2);
            expect(isCorrectChoice(e, opsi[0]!)).toBe(true);
            // Opsi yang sama dengan jawaban benar (kembar) bukan salah; hanya yang berbeda yang diuji.
            for (const salah of opsi.slice(1)) if (salah !== opsi[0]) expect(isCorrectChoice(e, salah)).toBe(false);
            expect(correctAnswerText(e)).not.toBe('');
            break;
          }
          case 'build': {
            const jawab = e.answer ?? [];
            expect(jawab.length).toBeGreaterThan(0);
            expect(isCorrectTiles(e, jawab)).toBe(true);
            expect(isCorrectTiles(e, [])).toBe(false);
            const pengecoh = e.distractors?.[0];
            if (pengecoh !== undefined) expect(isCorrectTiles(e, [...jawab, pengecoh])).toBe(false);
            const terbalik = [...jawab].reverse();
            if (normalizeTiles(terbalik) !== normalizeTiles(jawab)) expect(isCorrectTiles(e, terbalik)).toBe(false);
            break;
          }
          case 'match': {
            const pasangan = e.pairs ?? [];
            expect(pasangan.length).toBeGreaterThanOrEqual(3);
            for (const p of pasangan) expect(isMatch(e, p[0]!, p[1]!)).toBe(true);
            break;
          }
          default:
            break;
        }
      }
      // Jumlah soal sama dengan angka resmi materi.
      expect(diperiksa).toBe(bahasa === 'mandarin' ? 6907 : 4215);
    });
  }

  it('setiap pelajaran tetap bisa dimainkan saat dengar atau bicara mati', () => {
    for (const bahasa of ALL_LANGUAGES) {
      for (const [lo, so] of [[true, false], [false, true], [true, true]] as const) {
        for (const pelajaran of materiNyata(bahasa).sections.flatMap((s) => s.units.flatMap((u) => u.lessons))) {
          const hasil = pelajaran.exercises.map((e) => adapted(e, lo, so)).filter((e) => e !== null);
          const adaNilai = pelajaran.exercises.some(isGraded);
          // Sama dengan iOS: bila semua soal dinilai hilang, LessonRun memakai versi asli (diuji di T7).
          if (!lo || !so) expect(hasil.some(isGraded) || !adaNilai).toBe(true);
          if (lo) expect(hasil.some((e) => e!.type === 'listen')).toBe(false);
          if (so) expect(hasil.some((e) => e!.type === 'speak')).toBe(false);
        }
      }
    }
  });
});

describe('cocok dengan program Swift (angka acuan)', () => {
  /** Baris yang sama dengan yang ditulis program Swift kecil: jenis, teks jawaban, bisa dibaca, hasil adapted. */
  function barisAcuan(bahasa: 'mandarin' | 'english'): { sha: string; soal: number; diubah: number; dilewati: number; bicaraDilewati: number } {
    const garis: string[] = [];
    let diubah = 0, dilewati = 0, bicaraDilewati = 0;
    for (const e of semuaSoal(materiNyata(bahasa))) {
      const a = adapted(e, true, false);
      const b = adapted(e, false, true);
      if (e.type === 'listen') (a === null ? dilewati++ : diubah++);
      if (b === null) bicaraDilewati++;
      const aTeks = a === null ? 'nil' : `${a.type}:${a.prompt ?? ''}|${a.question ?? ''}|${a.options?.[0] ?? ''}|${a.key ?? ''}`;
      const baris = [e.type, correctAnswerText(e), canBecomeReading(e) ? '1' : '0', aTeks, b === null ? 'nil' : 'ada'].join('\t');
      garis.push(baris.replaceAll('\n', '\\n'));
    }
    return { sha: createHash('sha256').update(garis.join('\n')).digest('hex'), soal: garis.length, diubah, dilewati, bicaraDilewati };
  }

  for (const bahasa of ALL_LANGUAGES) {
    it(`${bahasa}: hasil TypeScript identik dengan Swift untuk semua soal`, () => {
      expect(barisAcuan(bahasa)).toEqual(acuan.penilaian[bahasa]);
    });
  }
});
