// Tes saringan Mode Anak (T8). Angka acuan: tes iOS (ContentFilterTests: 634->580 dan 423->364 pelajaran, unit tertutup,
// percakapan tertutup) dan keluaran ContentFilter.swift asli (tests/data/acuan-swift.json).
import { createHash } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { ALL_LANGUAGES, type AppLanguage } from '@base/entity/app-language.model';
import { allLessons, isGraded, type Course } from '@base/entity/course.model';
import { ContentFilter, FILTER_KINDS } from './content-filter.service';
import { isCorrectChoice, isCorrectTiles } from './grading.service';
import { LessonRun } from './lesson-run.service';
import { prepareCourse } from '@resolver/course.resolver';
import { makeLearnerName } from '@base/entity/learner-name.model';
import { MemoryStorage } from '@base/security/storage.service';
import { ProgressStore } from './progress-store.service';
import acuan from '@tests/data/acuan-swift.json';
import { materiNyata } from '@base/helper/testing/materi.testing';

const TUTUP = ['b18', 'b21', 'b26', 'b59', 'b60', 'en-b22', 'en-b29', 'en-b30', 'en-b34', 'en-b36', 'en-b41'];
const DIALOG_TUTUP = ['b23d2', 'b30d1', 'b32d1', 'b35d2', 'en-b20d1', 'en-b23d1'];

/** Daftar terlarang versi tes, sengaja lebih longgar dan ditulis terpisah dari saringan (sama dengan tes iOS). */
const TERLARANG = new RegExp(
  [
    'rokok', 'smok', 'cigar', '吸烟|抽烟|香烟|烟(?!花)',
    'al[ck]ohol', '\\barak', '\\bbir(nya)?\\b', '\\bbeer', '\\bwines?\\b', 'drunk', '酒(?!店)',
    '\\b(ber)?pacar(?!a\\b)', '\\bkencan(?!g)', '(boy|girl)friend', '\\bdating\\b', '\\bbr(eak|oke|oken|eaking)[ -]?up\\b',
    'selingkuh', '(?<!-)\\bputus\\b(?!-)', '[男女]朋友', '对象', '约会', '恋', '分手',
    '\\bgaji', 'salar(y|ies)', '\\bwages?\\b', '工资|薪',
    '(chōu|xī)\\s?yān', '\\bjiǔ(?!\\s?diàn)\\b.*(hē|jìng)|(hē|jìng|pí|dài)\\s?jiǔ', 'n(ǚ|án)\\s?péngyou', 'duìxiàng', 'gōngzī', 'fēnshǒu', 'dìliàn',
  ].join('|'),
  'iu',
);

/** True bila teks memuat kata terlarang menurut daftar tes (kecuali "mabuk" karena kendaraan). */
function buruk(s: string): boolean {
  return TERLARANG.test(s.replace(/mabuk (darat|laut|udara|kendaraan)/gu, ''));
}

/** Semua teks di dalam sebuah nilai tanpa peduli nama kolom (kolom "id" berisi id pelajaran dilewati, kecuali baris percakapan). */
function teks(v: unknown): string[] {
  if (typeof v === 'string') return [v];
  if (Array.isArray(v)) return v.flatMap(teks);
  if (typeof v === 'object' && v !== null) {
    const d = v as Record<string, unknown>;
    return Object.entries(d)
      .filter(([k, x]) => k !== 'id' || typeof x !== 'string' || d.hz !== undefined)
      .flatMap(([, x]) => teks(x));
  }
  return [];
}

/** JSON dengan kunci diurutkan, sama dengan keluaran program Swift pemeriksa. */
function kanonik(v: unknown): string {
  const urut = (x: unknown): unknown =>
    Array.isArray(x) ? x.map(urut)
    : typeof x === 'object' && x !== null ? Object.fromEntries(Object.keys(x).sort().map((k) => [k, urut((x as Record<string, unknown>)[k])]))
    : x;
  return JSON.stringify(urut(v));
}

const sha = (s: string): string => createHash('sha256').update(s).digest('hex');
const dewasa = (b: AppLanguage): Course => materiNyata(b);
const anak = (b: AppLanguage): Course => ContentFilter.kids(materiNyata(b)).course;
const unitDari = (c: Course) => c.sections.flatMap((s) => s.units);

describe('kata pemicu', () => {
  it('kata terlarang terdeteksi', () => {
    for (const s of ['Di sini boleh merokok?', 'rokok', "You can't smoke here", 'No smoking!', 'a cigarette', '抽烟', '吸烟', '烟',
      'alkohol', 'mengganti arak dengan teh', 'bir', 'Tambah satu BIR lagi!', 'alcohol', 'two beers', 'wine', 'He was drunk.', '啤酒', '敬酒',
      'pacarku', 'berpacaran', 'kencan', 'my boyfriend', 'girlfriends', 'dating', 'break up', 'Lisa and Tom broke up last month.',
      'putus (hubungan)', 'Aku putus dengan pacarku.', '男朋友', '女朋友', '对象', '约会', '异地恋', '分手',
      'gajinya tinggi', 'gaji', 'salary', 'wages', '工资', '薪水', '生日约会和烟花酒店'])
      expect(ContentFilter.hasTrigger(s), s).toBe(true);
  });

  it('kata yang diizinkan tidak terdeteksi', () => {
    for (const s of ['', '烟花', '酒店', '在酒店看烟花', 'mabuk kendaraan', 'mabuk laut', 'anginnya kencang', 'Maaf, suaramu putus-putus.', 'Talinya putus.',
      'keputusan', '结婚', 'menikah', 'upacara', 'biru', 'birthday', 'brown', '朋友', '我们一起吃饭吧', 'update', 'swine', 'wagon', 'harak'])
      expect(ContentFilter.hasTrigger(s), s).toBe(false);
  });
});

describe('seluruh isi kursus', () => {
  for (const b of ALL_LANGUAGES) {
    it(`${b}: materi anak tidak memuat teks terlarang (pemeriksa terpisah), dewasa memuatnya`, () => {
      const semua = teks(dewasa(b));
      const sisa = teks(anak(b));
      expect(semua.filter(buruk).length).toBeGreaterThan(20); // pemeriksa harus menemukan sesuatu di kursus asli
      expect(sisa.length).toBeGreaterThan(10_000);
      for (const s of new Set(sisa)) if (buruk(s) || ContentFilter.hasTrigger(s)) expect.unreachable(`${b}: ${s.slice(0, 160)}`);
    });
  }

  it('unit HSK 4 (37-58) tampil utuh, tanpa satu pun tersaring', () => {
    const baru = new Set(Array.from({ length: 22 }, (_, i) => `b${i + 37}`));
    const laporan = ContentFilter.kids(dewasa('mandarin')).report;
    // Tempat pada laporan berupa id unit atau id pelajaran ("b37v1"), jadi tiga huruf pertama cukup.
    for (const i of laporan.items) expect(baru.has(i.place.slice(0, 3)), `${i.place} ${i.kind}: ${i.text}`).toBe(false);
    const jumlah = (c: Course): number[] => unitDari(c).filter((u) => baru.has(u.id)).flatMap((u) => u.lessons.map((l) => l.exercises.length));
    expect(jumlah(dewasa('mandarin')).length).toBeGreaterThan(0);
    expect(jumlah(anak('mandarin'))).toEqual(jumlah(dewasa('mandarin')));
  });

  it('yang hilang hanya unit dan percakapan yang terdaftar; urutan, id, dan judul tetap', () => {
    for (const [b, sebelum, sesudah] of [['mandarin', 634, 580], ['english', 423, 364]] as const) {
      const a = dewasa(b), k = anak(b);
      expect(allLessons(a)).toHaveLength(sebelum);
      expect(allLessons(k)).toHaveLength(sesudah);
      const tersembunyi = new Set(unitDari(a).filter((u) => TUTUP.includes(u.id)).flatMap((u) => u.lessons.map((l) => l.id)));
      expect(allLessons(k).map((l) => l.id)).toEqual(allLessons(a).map((l) => l.id).filter((id) => !tersembunyi.has(id) && !DIALOG_TUTUP.includes(id)));
      expect(unitDari(k).map((u) => u.id)).toEqual(unitDari(a).map((u) => u.id).filter((id) => !TUTUP.includes(id)));
      expect(unitDari(k).map((u) => u.title)).toEqual(unitDari(a).filter((u) => !TUTUP.includes(u.id)).map((u) => u.title)); // nomor unit tidak diubah
      expect(k.sections.some((s) => s.units.length === 0)).toBe(false);
    }
  });

  it('kata yang diizinkan tetap ada', () => {
    const zh = teks(anak('mandarin')).join('\n');
    const en = teks(anak('english')).join('\n');
    for (const w of ['酒店', '结婚', 'menikah', 'mabuk kendaraan', 'kencang', 'keputusan']) expect(zh.includes(w), w).toBe(true);
    expect(en.includes('putus-putus')).toBe(true);
    expect(allLessons(anak('mandarin')).some((l) => l.id === 'b20v1')).toBe(true);
  });

  it('materi asli tidak diubah oleh saringan', () => {
    const sebelum = kanonik(dewasa('mandarin'));
    ContentFilter.kids(dewasa('mandarin'));
    expect(kanonik(dewasa('mandarin'))).toBe(sebelum);
  });

  it('soal yang tersisa tetap bisa dijawab dan hanya opsi, ubin, pasangan, atau baris yang berkurang', () => {
    for (const b of ALL_LANGUAGES) {
      const asli = new Map(allLessons(dewasa(b)).map((l) => [l.id, l]));
      for (const l of allLessons(anak(b))) {
        expect(l.exercises.some(isGraded), l.id).toBe(true);
        expect(l.title, l.id).not.toBe('');
        expect(l.subtitle, l.id).not.toBe('');
        const lama = asli.get(l.id)!.exercises;
        let dari = 0;
        for (const e of l.exercises) {
          const i = lama.findIndex((o, n) => n >= dari && o.type === e.type && o.prompt === e.prompt && o.question === e.question
            && JSON.stringify(o.answer) === JSON.stringify(e.answer) && o.audio === e.audio && o.title === e.title
            && o.options?.[0] === e.options?.[0] && o.explanation === e.explanation);
          if (i < 0) expect.unreachable(`${l.id}: soal tidak dikenal`);
          dari = i + 1;
          const o = lama[i]!;
          if (e.type === 'choice' || e.type === 'listen') {
            const opsi = e.options ?? [];
            expect(opsi.length, l.id).toBeGreaterThanOrEqual(2);
            for (const [sisi, dulu] of [[e.optionsSub, o.optionsSub], [e.optionsAudio, o.optionsAudio]] as const) {
              expect(sisi === undefined, l.id).toBe(dulu === undefined);
              if (!sisi || !dulu) continue;
              expect(sisi.length, l.id).toBe(opsi.length);
              opsi.forEach((x, n) => expect(sisi[n], l.id).toBe(dulu[o.options!.indexOf(x)]));
            }
            expect(isCorrectChoice(e, opsi[0]!)).toBe(true);
          } else if (e.type === 'build') {
            expect(isCorrectTiles(e, e.answer ?? []), l.id).toBe(true);
          } else if (e.type === 'match') {
            expect(e.pairs?.length ?? 0, l.id).toBeGreaterThanOrEqual(2);
          } else if (e.type === 'dialog') {
            expect(e.lines, l.id).toEqual(o.lines);
          } else if (e.type === 'info') {
            expect(((e.body ?? '') === '') && (e.examples ?? []).length === 0, `${l.id}: kartu kosong`).toBe(false);
          }
        }
      }
    }
  });

  it('cadangan saat suara dan mikrofon mati tetap versi tersaring', () => {
    for (const b of ALL_LANGUAGES) {
      for (const l of allLessons(anak(b))) {
        const sesi = new LessonRun(l.exercises, false, true, true);
        expect(sesi.queue.length, l.id).toBeGreaterThan(0);
        for (const s of teks(sesi.queue)) if (buruk(s)) expect.unreachable(`${l.id}: ${s}`);
      }
    }
  });

  it('saringan cepat (di bawah 500 md per bahasa)', () => {
    for (const b of ALL_LANGUAGES) {
      const mulai = performance.now();
      ContentFilter.kids(dewasa(b));
      expect(performance.now() - mulai).toBeLessThan(500);
    }
  });
});

describe('bersama pemuat dan nama pelajar', () => {
  it('nama yang kebetulan kata pemicu tidak menghilangkan materi (saring dulu, ganti nama kemudian)', () => {
    const nama = makeLearnerName('Bir', '酒');
    const c = prepareCourse(dewasa('mandarin'), { learner: nama, filter: (x) => ContentFilter.kids(x).course });
    expect(allLessons(c)).toHaveLength(580);
    expect(teks(c).length).toBe(teks(anak('mandarin')).length);
    expect(teks(c).some((s) => s.includes('Bir'))).toBe(true);
  });

  it('tanpa saringan materi dewasa dikembalikan apa adanya (objek yang sama)', () => {
    expect(prepareCourse(dewasa('mandarin'))).toBe(dewasa('mandarin'));
  });
});

describe('urutan dan hitungan antar mode', () => {
  const toko = (): ProgressStore => new ProgressStore({ storage: new MemoryStorage() });
  const pelajaran = (c: Course, id: string) => allLessons(c).find((l) => l.id === id)!;

  it('urutan tetap benar saat pindah antara mode Anak dan Dewasa', () => {
    const zhAnak = anak('mandarin'), zhDewasa = dewasa('mandarin');
    const p = toko();
    p.configure(zhAnak);
    expect(p.currentLesson()?.id).toBe(allLessons(zhAnak)[0]!.id);
    const akhir = unitDari(zhAnak).find((u) => u.id === 'b17')!.lessons.at(-1)!;
    p.jump(akhir);
    p.finish(akhir, 10);
    expect(p.currentLesson()?.id).toBe('rv3a');
    expect(p.status(pelajaran(zhAnak, 'rv3a'))).toBe('sekarang');
    p.finish(pelajaran(zhAnak, 'rv3a'), 10);
    p.configure(zhDewasa); // pindah ke Dewasa
    expect(p.status(pelajaran(zhDewasa, 'rv3a'))).toBe('selesai');
    expect(p.isUnlocked(pelajaran(zhDewasa, 'rv3a'))).toBe(true);
    expect(p.currentLesson()?.id).toBe('b18v1'); // unit tertutup di Anak muncul lagi
    for (const l of unitDari(zhDewasa).find((u) => u.id === 'b18')!.lessons) p.finish(l, 10);
    p.configure(zhAnak);
    expect(allLessons(zhAnak).some((l) => l.id.startsWith('b18'))).toBe(false);
    p.configure(zhDewasa);
    for (const l of unitDari(zhDewasa).find((u) => u.id === 'b18')!.lessons) expect(p.isCompleted(l)).toBe(true);
  });

  it('lompat di Mode Anak hanya menandai pelajaran yang tampil', () => {
    for (const [b, pertama, indeksBagian] of [['mandarin', 'b22v1', 3], ['english', 'en-b31v1', 4]] as const) {
      const k = anak(b);
      const p = toko();
      p.configure(k);
      const target = k.sections[indeksBagian]!.units[0]!.lessons[0]!;
      expect(target.id).toBe(pertama);
      const terlihat = allLessons(k).slice(0, allLessons(k).findIndex((l) => l.id === pertama));
      expect(p.lessonsToSkip(target).map((l) => l.id)).toEqual(terlihat.map((l) => l.id));
      p.jump(target);
      expect(p.currentLesson()?.id).toBe(pertama);
      p.configure(dewasa(b)); // pindah ke Dewasa
      const tersembunyi = allLessons(dewasa(b)).filter((l) => !terlihat.some((t) => t.id === l.id) && l.id !== pertama);
      expect(tersembunyi.some((l) => p.isSkipped(l) && !allLessons(k).some((x) => x.id === l.id))).toBe(false);
    }
  });

  it('hitungan selesai: nama tingkat tidak turun saat pindah ke Anak, bahasa lain dihitung sendiri', () => {
    for (const b of ALL_LANGUAGES) {
      const p = toko();
      p.setLanguage(b);
      const d = dewasa(b), k = anak(b);
      p.configure(d);
      for (const l of allLessons(d)) p.finish(l, 1);
      const total = allLessons(d).length, xp = p.xp;
      p.configure(k);
      expect(allLessons(k).filter((l) => p.isCompleted(l))).toHaveLength(allLessons(k).length);
      for (const u of unitDari(k)) expect(p.completedCount(u), u.id).toBe(u.lessons.length);
      expect(p.completedInLanguage).toBe(total);
      expect(p.xp).toBe(xp);
      p.setLanguage(b === 'english' ? 'mandarin' : 'english');
      expect(p.completedInLanguage).toBe(0);
    }
  });
});

describe('dibandingkan dengan ContentFilter.swift asli', () => {
  for (const b of ALL_LANGUAGES) {
    it(`${b}: jumlah, isi kursus tersaring, dan laporan identik dengan Swift`, () => {
      const { course, report } = ContentFilter.kids(dewasa(b));
      const laporan = report.items.map((i) => `${i.kind} | ${i.place} | ${i.text.replaceAll('\n', ' / ')}`).join('\n');
      const ac = acuan.saringanAnak[b];
      expect({
        bagian: course.sections.length, unit: unitDari(course).length, pelajaran: allLessons(course).length,
        soal: allLessons(course).flatMap((l) => l.exercises).length, laporan: report.items.length,
      }).toEqual({ bagian: ac.bagian, unit: ac.unit, pelajaran: ac.pelajaran, soal: ac.soal, laporan: ac.laporan });
      expect(sha(laporan)).toBe(ac.shaLaporan);
      expect(sha(kanonik(course))).toBe(ac.shaKursus);
    });
  }

  it('semua jenis laporan terdaftar dan dipakai', () => {
    const dipakai = new Set(ALL_LANGUAGES.flatMap((b) => ContentFilter.kids(dewasa(b)).report.items.map((i) => i.kind)));
    for (const i of dipakai) expect(FILTER_KINDS.includes(i), i).toBe(true);
    expect(dipakai.size).toBeGreaterThanOrEqual(9);
  });
});
