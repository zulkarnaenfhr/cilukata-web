// @vitest-environment node
// Tes kelengkapan padanan Inggris untuk label dari data materi (`label-en.message.ts`): nama bagian dan unit,
// judul pelajaran Mandarin dan Inggris, petunjuk soal yang berulang, serta tokoh dan topik Video Call.
import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { LABEL_EN } from '@base/helper/message/label-en.message';
import { LABEL_EN_JEPANG } from '@base/helper/message/label-en-jepang.message';
import { LABEL_EN_SIMAK } from '@base/helper/message/label-en-simak.message';
import type { Course, Exercise } from '@base/entity/course.model';

const baca = <T>(nama: string): T => JSON.parse(fs.readFileSync(path.join(process.cwd(), 'public/data', nama), 'utf8')) as T;
const BERKAS = ['course.json', 'course_en.json', 'course_ja.json', 'course_ja_n4.json', 'course_ja_n3.json', 'course_ja_n2.json', 'course_ja_n1.json'];
const kursus = BERKAS.map((b) => [b, baca<Course>(b)] as const);
const bagian = kursus.flatMap(([, k]) => k.sections);
const unit = bagian.flatMap((s) => s.units);
const soal: Exercise[] = unit.flatMap((u) => u.lessons.flatMap((l) => l.exercises));
const panggilan = baca<{ tokoh: Record<string, { peran: string }[]>; ceritaInggris: { judul: string; kemampuan: string }[] }>('panggilan.json');
const jepang = baca<{ tokoh: { peran: string }[]; topik: { judul: string; keterangan: string }[] }>('panggilan_ja.json');
const cerita = baca<Record<string, { judul: string; babak: { judul: string }[] }>>('cerita_vc.json');

/** Petunjuk soal yang muncul berkali-kali adalah kalimat perintah aplikasi, bukan isi materi. */
const hitung = new Map<string, number>();
for (const e of soal) if (e.prompt) hitung.set(e.prompt, (hitung.get(e.prompt) ?? 0) + 1);

const WAJIB: Record<string, string[]> = {
  bagian: bagian.flatMap((s) => [s.title, s.subtitle]),
  unit: unit.map((u) => u.subtitle),
  pelajaran: kursus.filter(([b]) => b === 'course.json' || b === 'course_en.json').flatMap(([, k]) => k.sections.flatMap((s) => s.units.flatMap((u) => u.lessons.map((l) => l.title)))),
  petunjuk: [...hitung].filter(([, n]) => n >= 3).map(([p]) => p),
  tokoh: [...Object.values(panggilan.tokoh).flat(), ...jepang.tokoh].map((t) => t.peran),
  panggilan: [
    ...jepang.topik.flatMap((t) => [t.judul, t.keterangan]),
    ...panggilan.ceritaInggris.flatMap((c) => [c.judul, c.kemampuan]),
    ...Object.values(cerita).flatMap((c) => [c.judul, ...c.babak.map((b) => b.judul)]),
  ],
};

describe('padanan Inggris label data', () => {
  it.each(Object.entries(WAJIB))('semua label %s punya padanan', (_, daftar) => {
    expect(daftar.length).toBeGreaterThan(0);
    expect([...new Set(daftar)].filter((t) => !(t in LABEL_EN))).toEqual([]);
  });

  it('tidak ada kunci yang sudah tidak ada di data, dan jumlahnya kecil', () => {
    const semua = BERKAS.concat('panggilan.json', 'panggilan_ja.json', 'cerita_vc.json').map((b) => fs.readFileSync(path.join(process.cwd(), 'public/data', b), 'utf8')).join('\n');
    expect(Object.keys(LABEL_EN).filter((k) => !semua.includes(JSON.stringify(k).slice(1, -1)))).toEqual([]);
    expect(Object.keys(LABEL_EN).length).toBeLessThan(600);
  });
});

// Judul materi Jepang ada di tabel tersendiri (`label-en-jepang.message.ts`) yang dimuat bersama kursus Jepang.
describe('padanan Inggris judul materi Jepang', () => {
  const pelajaran = kursus.filter(([b]) => b.startsWith('course_ja')).flatMap(([, k]) => k.sections.flatMap((s) => s.units.flatMap((u) => u.lessons)));
  const adaKanaKanji = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/u;
  const wajib: Record<string, string[]> = {
    'judul pelajaran': pelajaran.map((l) => l.title),
    // Anak judul berupa daftar kana tidak diterjemahkan; yang berupa kalimat Indonesia wajib.
    'anak judul': pelajaran.map((l) => l.subtitle).filter((t) => !adaKanaKanji.test(t)),
    'judul kartu': pelajaran.flatMap((l) => l.exercises.flatMap((e) => (e.title ? [e.title] : []))),
  };
  const ada = (t: string): boolean => Object.hasOwn(LABEL_EN, t) || Object.hasOwn(LABEL_EN_JEPANG, t);

  it.each(Object.entries(wajib))('semua %s punya padanan', (_, daftar) => {
    expect(daftar.length).toBeGreaterThan(0);
    expect([...new Set(daftar)].filter((t) => !ada(t))).toEqual([]);
  });

  it('tidak ada kunci basi, kunci ganda dengan tabel umum, atau nilai kosong', () => {
    const dipakai = new Set(Object.values(wajib).flat());
    expect(Object.keys(LABEL_EN_JEPANG).filter((k) => !dipakai.has(k))).toEqual([]);
    expect(Object.keys(LABEL_EN_JEPANG).filter((k) => Object.hasOwn(LABEL_EN, k))).toEqual([]);
    expect(Object.values(LABEL_EN_JEPANG).filter((v) => !v.trim())).toEqual([]);
  });
});

// Judul percakapan (tampil di Menyimak) ada di `label-en-simak.message.ts`; yang Jepang sudah ada di tabel Jepang.
describe('padanan Inggris judul percakapan Menyimak', () => {
  const judul = [...new Set(kursus.flatMap(([, k]) => k.sections.flatMap((s) => s.units.flatMap((u) => u.lessons.flatMap((l) =>
    l.exercises.filter((e) => e.type === 'dialog' && e.lines?.length).map((e) => e.title ?? l.title))))))];
  const ada = (t: string): boolean => [LABEL_EN, LABEL_EN_JEPANG, LABEL_EN_SIMAK].some((tabel) => Object.hasOwn(tabel, t));

  it('semua judul punya padanan', () => {
    expect(judul.length).toBeGreaterThan(100);
    expect(judul.filter((t) => !ada(t))).toEqual([]);
  });

  it('tidak ada kunci basi, kunci ganda, atau nilai kosong', () => {
    expect(Object.keys(LABEL_EN_SIMAK).filter((k) => !judul.includes(k) || Object.hasOwn(LABEL_EN, k))).toEqual([]);
    expect(Object.values(LABEL_EN_SIMAK).filter((v) => !v.trim())).toEqual([]);
  });
});
