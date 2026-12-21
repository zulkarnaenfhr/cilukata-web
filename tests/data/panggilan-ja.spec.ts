// @vitest-environment node
// Tes isi naskah Video Call Jepang (`panggilan_ja.json`): empat topik, 6 sampai 8 giliran, kanji berfurigana,
// romaji dan arti Indonesia di setiap kalimat, contoh jawaban yang lulus penilai, dan jawaban giliran lain yang ditolak.
import { describe, expect, it } from 'vitest';
import { berkasMateri } from '@base/helper/testing/materi.testing';
import { panggilanNyata } from '@base/helper/testing/panggilan.testing';
import { ORIGINAL_NAME } from '@base/entity/learner-name.model';
import { bacaanJepang, pecahFurigana, tulisanJepang } from '@base/helper/util/furigana.util';
import { cocokJepang } from '@service/japanese-grader.service';

const data = panggilanNyata();
const ja = data.topikJepang;
/** Kanji yang tidak diikuti bacaan di kurung siku (furigana wajib ada untuk setiap kanji). */
const KANJI_TANPA_BACAAN = /[\u3400-\u9fff々]+(?!\[)/gu;
/** Baris pelajar: pembicara bernama pelajar (Andi). */
const pelajar = (topik: (typeof ja)[number]) => topik.percakapan[0]!.filter((l) => l.speaker === ORIGINAL_NAME.id);

describe('Video Call Jepang: topik dan bentuknya', () => {
  it('ada minimal empat topik, dengan id dan unit materi yang ada di kursus Jepang', () => {
    expect(ja.length).toBeGreaterThanOrEqual(4);
    expect(new Set(ja.map((t) => t.id)).size).toBe(ja.length);
    const materi = berkasMateri('course_ja.json') as { sections: { units: { id: string }[] }[] };
    const units = new Set(materi.sections.flatMap((s) => s.units.map((u) => u.id)));
    for (const t of ja) expect(units.has(t.unitId ?? ""), t.id).toBe(true);
  });

  it.each(ja.map((t) => [t.id, t] as const))('%s: 6 sampai 8 giliran, dimulai tokoh, dan punya contoh jawaban pelajar', (_, t) => {
    const dialog = t.percakapan[0]!;
    expect(dialog.length).toBeGreaterThanOrEqual(6);
    expect(dialog.length).toBeLessThanOrEqual(8);
    expect(dialog[0]!.speaker).not.toBe(ORIGINAL_NAME.id);
    expect(pelajar(t).length).toBeGreaterThanOrEqual(3);
    for (const l of dialog) {
      expect(l.hz.trim(), t.id).not.toBe('');
      expect(l.py.trim(), t.id).not.toBe('');
      expect(l.id.trim(), t.id).not.toBe('');
    }
  });

  it('setiap kanji punya furigana, romaji hanya huruf Latin, dan bacaan kana tidak memuat kanji', () => {
    for (const t of ja) for (const l of t.percakapan[0]!) {
      expect(l.hz.replace(/[\u3400-\u9fff々]+\[[^[\]]+\]/gu, '').match(KANJI_TANPA_BACAAN), `${t.id}: ${l.hz}`).toBeNull();
      expect(/^[\x20-\x7e]+$/.test(l.py), `${t.id} romaji: ${l.py}`).toBe(true);
      expect(/[\u3400-\u9fff]/.test(bacaanJepang(l.hz)), `${t.id} bacaan: ${l.hz}`).toBe(false);
    }
  });

  it('furigana dan tulisan tidak punya kurung siku yang tersisa', () => {
    for (const t of ja) for (const l of t.percakapan[0]!) {
      expect(tulisanJepang(l.hz)).not.toMatch(/[[\]]/);
      expect(pecahFurigana(l.hz).every((b) => b.teks.length > 0)).toBe(true);
    }
  });
});

describe('Video Call Jepang: penilaian jawaban', () => {
  it.each(ja.map((t) => [t.id, t] as const))('%s: setiap contoh jawaban lulus penilai, lewat kanji, kana, atau romaji', (_, t) => {
    for (const l of pelajar(t)) {
      expect(cocokJepang(tulisanJepang(l.hz), l.hz), `tulisan: ${l.hz}`).toBe(true);
      expect(cocokJepang(bacaanJepang(l.hz), l.hz), `kana: ${l.hz}`).toBe(true);
      expect(cocokJepang(l.py, l.hz), `romaji: ${l.py}`).toBe(true);
    }
  });

  it.each(ja.map((t) => [t.id, t] as const))('%s: jawaban untuk giliran lain tidak lulus (tidak bisa ditebak sembarangan)', (_, t) => {
    const jawaban = pelajar(t);
    for (const a of jawaban) {
      for (const b of jawaban) {
        if (a === b) continue;
        expect(cocokJepang(tulisanJepang(b.hz), a.hz), `${tulisanJepang(b.hz)} dianggap jawaban ${tulisanJepang(a.hz)}`).toBe(false);
      }
    }
  });
});
