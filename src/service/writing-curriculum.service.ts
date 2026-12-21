// Aksara yang dilatih tiap unit kursus, urut menurut kemunculan pertama. Padanan `WritingCurriculum` di iOS:
// isi unit dibaca sebagai JSON dengan nama kolom terurut, supaya urutannya tetap.
import type { Course } from '@base/entity/course.model';
import { adaHanzi } from '@base/helper/util/teks.util';
import { ContentFilter } from './content-filter.service';

/** Aksara latihan satu unit. */
export interface UnitTulis {
  id: string;
  title: string;
  subtitle: string;
  /** Urutan unit di materi (menentukan warnanya). */
  indeks: number;
  chars: string[];
}

/** JSON dengan nama kolom terurut abjad. */
function teksTerurut(nilai: unknown): string {
  return JSON.stringify(nilai, (_, v: unknown) =>
    v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.entries(v).sort(([a], [b]) => (a < b ? -1 : 1))) : v);
}

/**
 * Daftar aksara tiap unit tanpa pengulangan. `anak` melewati aksara pemicu (mis. 酒 tetap ada di kata, tetapi tidak dilatih).
 * `ada` menentukan aksara yang dihitung (Hanzi untuk Mandarin, kana dan kanji untuk Jepang).
 */
export function daftarUnitTulis(course: Course, berdata: ReadonlySet<string>, anak: boolean, ada: (c: string) => boolean = adaHanzi): UnitTulis[] {
  const sudah = new Set<string>();
  const hasil: UnitTulis[] = [];
  course.sections.flatMap((s) => s.units).forEach((u, indeks) => {
    const chars: string[] = [];
    for (const c of teksTerurut(u)) {
      if (sudah.has(c) || !ada(c)) continue;
      sudah.add(c);
      if (anak && ContentFilter.hasTrigger(c)) continue;
      if (berdata.has(c)) chars.push(c);
    }
    if (chars.length) hasil.push({ id: u.id, title: u.title, subtitle: u.subtitle, indeks, chars });
  });
  return hasil;
}

/** Aksara yang bisa dilatih dari teks bebas (`ada` sama dengan di `daftarUnitTulis`). */
export function bisaDilatih(teks: string, berdata: ReadonlySet<string>, ada: (c: string) => boolean = adaHanzi): string[] {
  return [...teks].filter((c) => ada(c) && berdata.has(c));
}
