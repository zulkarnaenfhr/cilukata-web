// Tes LessonRun (T7). Skenario dari LessonFlowTests dan MistakeBookTests iOS, ditambah simulasi semua pelajaran
// yang dibandingkan dengan salinan LessonRun.swift (ringkasan SHA-256 di tests/data/acuan-swift.json).
import { createHash } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { ALL_LANGUAGES } from '@base/entity/app-language.model';
import { allLessons, isGraded, type Exercise } from '@base/entity/course.model';
import { LessonRun, type SessionKind } from './lesson-run.service';
import { MemoryStorage } from '@base/security/storage.service';
import { ProgressStore } from './progress-store.service';
import acuan from '@tests/data/acuan-swift.json';
import { materiNyata, soal } from '@base/helper/testing/materi.testing';

/** Soal contoh menurut jenis (isi sama dengan `exercise(_:)` di LessonFlowTests). */
function contoh(type: Exercise['type'], key?: string): Exercise {
  const e = soal(type, { prompt: 'Pilih', question: '你好', options: ['halo', 'dadah'], answer: ['你好'], pairs: [['你', 'kamu']] });
  if (key !== undefined) e.key = key;
  return e;
}

/** Menjalankan sesi dengan jenis soal tertentu. */
function jalan(types: Exercise['type'][], opsi: { practice?: boolean; lo?: boolean; so?: boolean; kind?: SessionKind } = {}): LessonRun {
  return new LessonRun(types.map((t) => contoh(t)), opsi.practice ?? false, opsi.lo ?? false, opsi.so ?? false, opsi.kind ?? 'lesson');
}

/** Penyimpanan kemajuan baru di memori. */
const toko = (): ProgressStore => new ProgressStore({ storage: new MemoryStorage() });

describe('hati tak terbatas dan soal salah diulang', () => {
  it('dua puluh jawaban salah tetap bisa selesai; tiap soal diulang tepat sekali', () => {
    const r = jalan(Array(20).fill('choice'));
    let langkah = 0;
    while (!r.finished && langkah < 100) {
      expect(r.willRetry, `langkah ${langkah}`).toBe(langkah < 20);
      r.answer(false);
      r.advance();
      langkah++;
    }
    expect(r.finished).toBe(true);
    expect(langkah).toBe(40);
    expect(r.mistakes).toBe(40);
    expect(r.accuracy).toBe(0);
    expect(r.earnedXP).toBe(10);
  });

  it('soal salah kembali sekali di akhir', () => {
    const r = jalan(['choice', 'build']);
    r.answer(false);
    r.advance();
    expect(r.current?.type).toBe('build');
    r.answer(true);
    r.advance();
    expect(r.current?.type).toBe('choice');
    expect(r.willRetry).toBe(false);
    r.answer(true);
    r.advance();
    expect(r.finished).toBe(true);
    expect(r.accuracy).toBe(67);
    expect(r.progress).toBe(1);
  });

  it('sesi yang sudah selesai tidak berubah lagi', () => {
    const r = jalan(['choice']);
    r.answer(true);
    r.advance();
    expect(r.finished).toBe(true);
    expect(r.current).toBeUndefined();
    r.answer(false);
    r.advance();
    r.skip(true, true);
    expect([r.correctCount, r.mistakes, r.willRetry]).toEqual([1, 0, false]);
  });
});

describe('XP, ketepatan, dan penyimpanan', () => {
  it('aturan XP: 10 (5 bila ulangan) tambah 5 bila tanpa salah', () => {
    for (const [practice, benar, xp] of [[false, true, 15], [false, false, 10], [true, true, 10], [true, false, 5]] as const) {
      const r = jalan(['choice'], { practice });
      r.answer(benar);
      expect(r.earnedXP, `ulangan=${practice} benar=${benar}`).toBe(xp);
    }
  });

  it('tanpa jawaban ketepatan penuh dan kartu materi menuntaskan sesi', () => {
    const r = jalan(['info']);
    r.advance();
    expect(r.finished).toBe(true);
    expect(r.accuracy).toBe(100);
    expect(r.progress).toBe(1);
  });

  it('pelajaran tersimpan tepat sekali dan XP tidak berubah jadi XP ulangan', () => {
    const p = toko();
    const pelajaran = allLessons(materiNyata('mandarin'))[0]!;
    const r = new LessonRun(pelajaran.exercises, p.isCompleted(pelajaran), false, false);
    r.save(pelajaran, p);
    expect(p.isCompleted(pelajaran)).toBe(true);
    expect(r.earnedXP).toBe(15);
    for (let i = 0; i < 5; i++) r.save(pelajaran, p);
    expect(p.xp).toBe(15);
    expect(p.timesCompleted(pelajaran)).toBe(1);
  });

  it('hanya sesi pelajaran yang memberi XP dan menandai selesai', () => {
    const p = toko();
    const pelajaran = allLessons(materiNyata('mandarin'))[0]!;
    for (const kind of ['review', 'warmup', 'exam', 'placement'] as const) {
      const r = new LessonRun([contoh('choice', 'a')], false, false, false, kind);
      r.answer(true);
      r.advance();
      r.save(pelajaran, p);
    }
    expect(p.xp).toBe(0);
    expect(p.isCompleted(pelajaran)).toBe(false);
  });

  it('latihan dan ujian baru terhitung untuk hari beruntun bila ada yang dijawab', () => {
    const r = jalan(['choice'], { kind: 'review' });
    expect(r.countsForStreak).toBe(false);
    r.answer(true);
    expect(r.countsForStreak).toBe(true);
    expect(jalan(['choice'], { kind: 'lesson' }).countsForStreak).toBe(true);
    expect(jalan(['choice'], { kind: 'warmup' }).countsForStreak).toBe(false);
    expect(jalan(['choice'], { kind: 'placement' }).countsForStreak).toBe(false);
    const u = jalan(['choice'], { kind: 'exam' });
    expect(u.countsForStreak).toBe(false);
    u.answer(false);
    expect(u.countsForStreak).toBe(true);
  });

  it('latihan dan pelajaran memperbarui hari beruntun lewat recordStudy', () => {
    const p = toko();
    const r = jalan(['choice'], { kind: 'review' });
    r.answer(true, p);
    if (r.countsForStreak) p.recordStudy();
    expect(p.displayStreak).toBe(1);
    expect(p.xp).toBe(0);
  });
});

describe('buku kesalahan dari sesi', () => {
  it('salah dan ulangan yang salah dicatat; benar pada ulangan tidak dihitung', () => {
    const p = toko();
    let r = new LessonRun([contoh('choice', 'a')], false, false, false);
    r.answer(false, p);
    r.advance();
    r.answer(false, p);
    r.advance();
    expect(p.mistakes.a?.wrong).toBe(2);
    expect(Object.keys(p.mistakes)).toHaveLength(1);

    r = new LessonRun([contoh('choice', 'b')], false, false, false);
    r.answer(false, p);
    r.advance();
    r.answer(true, p);
    r.advance();
    expect(p.mistakes.b?.right).toBe(0); // benar pada ulangan tidak dihitung
    r = new LessonRun([contoh('choice', 'b')], false, false, false);
    r.answer(true, p);
    expect(p.mistakes.b?.right).toBe(1);
    expect(r.missed).toEqual([]);
  });

  it('hanya soal bernilai (bukan pasangkan, kartu, percakapan) yang dicatat', () => {
    for (const type of ['match', 'info', 'dialog'] as const) {
      const p = toko();
      const r = new LessonRun([contoh(type, 'a')], false, false, false);
      r.answer(false, p);
      expect(p.mistakes, type).toEqual({});
    }
    for (const type of ['choice', 'listen', 'build', 'speak'] as const) {
      const p = toko();
      const r = new LessonRun([contoh(type, 'a')], false, false, false);
      r.answer(false, p);
      expect(Object.keys(p.mistakes), type).toHaveLength(1);
      expect(r.missed).toEqual(['a']);
    }
  });

  it('tes penempatan tidak menyentuh buku kesalahan, tetapi tetap mencatat soal yang meleset', () => {
    const p = toko();
    const r = new LessonRun([contoh('choice', 'a')], false, false, false, 'placement');
    r.answer(false, p);
    expect(p.mistakes).toEqual({});
    expect(r.missed).toEqual(['a']);
  });

  it('soal tanpa key tidak dicatat', () => {
    const p = toko();
    new LessonRun([contoh('choice')], false, false, false).answer(false, p);
    expect(p.mistakes).toEqual({});
  });
});

describe('jenis sesi', () => {
  it('latihan mengulang soal salah; pemanasan dan ujian tidak', () => {
    expect(jalan(['choice'], { kind: 'review' }).willRetry).toBe(true);
    for (const kind of ['warmup', 'exam'] as const) {
      const r = jalan(['choice'], { kind });
      expect(r.willRetry).toBe(false);
      r.answer(false);
      r.advance();
      expect(r.finished).toBe(true);
    }
  });

  it('hanya pelajaran yang kembali ke soal asli bila semua soal dinilai hilang', () => {
    const e = soal('listen', { prompt: 'Pilih', options: ['a', 'b'] }); // tanpa audio: hilang saat dengar mati
    expect(new LessonRun([e], false, true, false).queue).toHaveLength(1);
    expect(new LessonRun([e], false, true, false, 'review').queue).toHaveLength(0);
  });

  it('pelajaran berisi kartu dan bicara saja tetap punya soal saat bicara mati', () => {
    expect(jalan(['info', 'speak'], { so: true }).queue.map((e) => e.type)).toEqual(['info', 'speak']);
    expect(jalan(['choice', 'speak'], { so: true }).queue.map((e) => e.type)).toEqual(['choice']);
  });
});

describe('tombol "tidak bisa dengar/bicara" saat sesi berjalan', () => {
  it('melewati soal dengar dan sisanya yang tidak bisa diubah', () => {
    const r = jalan(['listen', 'choice', 'listen', 'speak']);
    r.skip(true, false);
    expect(r.current?.type).toBe('choice');
    r.answer(true);
    r.advance();
    expect(r.current?.type).toBe('speak');
    r.skip(true, true);
    expect(r.finished).toBe(true);
    expect(r.progress).toBe(1);
  });

  it('soal dengar yang bisa dibaca diubah menjadi soal pilihan dengan key sama', () => {
    const dengar = soal('listen', { prompt: 'Apa artinya?', audio: '你好', options: ['halo', 'dadah'], key: 'zh:x' });
    const r = new LessonRun([dengar, contoh('choice')], false, false, false);
    r.skip(true, false);
    expect(r.current?.type).toBe('choice');
    expect(r.current?.question).toBe('你好');
    expect(r.current?.key).toBe('zh:x');
    expect(r.queue).toHaveLength(2);
  });

  it('ujian: soal yang tidak bisa diubah diganti dari cadangan', () => {
    const dengar = soal('listen', { prompt: 'Pilih', audio: '你好', options: ['a', 'b'] });
    const cadangan = contoh('choice', 'cadangan');
    const r = new LessonRun([contoh('choice', 'a'), dengar, dengar], false, false, false, 'exam', [cadangan, cadangan]);
    r.answer(true);
    r.advance();
    r.skip(true, false);
    expect(r.current?.key).toBe('cadangan');
    expect(r.queue.map((e) => e.key)).toEqual(['a', 'cadangan', 'cadangan']);
    expect(r.progress).toBe(1 / 3);
  });
});

/** Satu skenario simulasi; harus sama persis dengan fungsi `simulate` di program Swift pemeriksa. */
function simulasi(ex: readonly Exercise[], cadangan: readonly Exercise[], kind: SessionKind, lo: boolean, so: boolean, pola: number, practice: boolean): string {
  const r = new LessonRun(ex, practice, lo, so, kind, kind === 'exam' ? cadangan : []);
  let langkah = 0;
  let jejak = '';
  while (!r.finished && langkah < 2000) {
    if (pola === 3 && langkah === 1) {
      r.skip(true, true);
      langkah++;
      jejak += 'S';
      continue;
    }
    const c = r.current;
    if (c && isGraded(c)) {
      const ok = pola === 0 ? true : pola === 1 ? false : langkah % 3 !== 0;
      jejak += ok ? '+' : '-';
      r.answer(ok);
    } else {
      jejak += '.';
    }
    r.advance();
    langkah++;
  }
  return [
    jejak, String(langkah), String(r.correctCount), String(r.mistakes), String(r.missed.length), r.missed.join(','), String(r.accuracy), String(r.earnedXP),
    String(Math.round(r.progress * 1000)), r.finished ? '1' : '0', r.countsForStreak ? '1' : '0', String(r.queue.length), r.queue.map((e) => e.type.slice(0, 2)).join(','),
  ].join('|');
}

describe('semua pelajaran nyata dibandingkan dengan Swift', () => {
  for (const bahasa of ALL_LANGUAGES) {
    it(`${bahasa}: tiap sesi simulasi selesai, dan ringkasan identik dengan LessonRun.swift`, () => {
      const pelajaran = allLessons(materiNyata(bahasa));
      const kelompok = new Map<string, string[]>();
      pelajaran.forEach((l, i) => {
        const cadangan = pelajaran[(i + 1) % pelajaran.length]!.exercises;
        for (const kind of ['lesson', 'review', 'exam'] as const) {
          for (const lo of [false, true]) {
            for (const so of [false, true]) {
              for (let pola = 0; pola < 4; pola++) {
                const baris = simulasi(l.exercises, cadangan, kind, lo, so, pola, pola === 2);
                // Setiap sesi harus selesai dengan kemajuan penuh.
                expect(baris.split('|')[9], `${l.id} ${kind} ${lo} ${so} p${pola}`).toBe('1');
                const k = `${kind}/${lo ? 'dengarMati' : 'dengar'}/${so ? 'bicaraMati' : 'bicara'}/p${pola}`;
                (kelompok.get(k) ?? kelompok.set(k, []).get(k)!).push(`${l.id}|${baris}`);
              }
            }
          }
        }
      });
      const hasil: Record<string, string> = {};
      for (const [k, v] of kelompok) hasil[k] = createHash('sha256').update(v.join('\n')).digest('hex');
      expect(Object.keys(hasil)).toHaveLength(48);
      expect(hasil).toEqual(acuan.sesiPelajaran[bahasa]);
    });
  }
});
