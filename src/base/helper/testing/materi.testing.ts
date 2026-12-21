// Pembantu tes: membaca materi nyata dari public/data tanpa jaringan.
import fs from 'node:fs';
import path from 'node:path';
import type { AppLanguage } from '@base/entity/app-language.model';
import { languageInfo } from '@base/entity/app-language.model';
import { allLessons, type Course, type Exercise } from '@base/entity/course.model';
import { PinyinTable, periksaPinyin } from '@base/entity/pinyin-table.model';
import { parseCourse } from '@resolver/course.resolver';

/** Cache materi mentah per bahasa supaya tiap berkas tes tidak membaca ulang 3,6 MB. */
const cache = new Map<AppLanguage, Course>();

/** Isi satu berkas di public/data. */
export function berkasMateri(nama: string): unknown {
  return JSON.parse(fs.readFileSync(path.join(process.cwd(), 'public', 'data', nama), 'utf8'));
}

/** Materi asli satu bahasa dari public/data (jangan diubah). */
export function materiNyata(language: AppLanguage): Course {
  let c = cache.get(language);
  if (!c) {
    // Materi yang dipecah per tingkat digabung, seperti yang dilakukan pemuat.
    const awal = parseCourse(berkasMateri(languageInfo(language).courseFile));
    const lanjutan = (awal.lanjutan ?? []).flatMap((l) => parseCourse(berkasMateri(l.berkas)).sections);
    c = lanjutan.length ? { title: awal.title, sections: [...awal.sections, ...lanjutan] } : awal;
    cache.set(language, c);
  }
  return c;
}

/** Semua soal sebuah kursus, berurutan. */
export function semuaSoal(c: Course): Exercise[] {
  return allLessons(c).flatMap((l) => l.exercises);
}

/** Soal contoh dengan kolom bebas; dipakai tes aturan kecil. */
export function soal(type: Exercise['type'], isi: Partial<Exercise> = {}): Exercise {
  return { type, ...isi };
}

/** Isi mentah `public/data/pinyin.json` (dibaca sekali). */
let pinyinMentah: unknown;

/** Isi mentah berkas tabel pinyin nyata. */
export function pinyinNyataMentah(): unknown {
  pinyinMentah ??= JSON.parse(fs.readFileSync(path.join(process.cwd(), 'public', 'data', 'pinyin.json'), 'utf8'));
  return pinyinMentah;
}

/** Tabel pinyin nyata dari public/data (tanpa jaringan). */
export function tabelPinyinNyata(): PinyinTable {
  return new PinyinTable(periksaPinyin(pinyinNyataMentah()).suku);
}
