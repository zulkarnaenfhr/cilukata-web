// Saringan materi untuk Mode Anak. Padanan `ContentFilter.swift` di iOS: aturannya, daftar pemicu,
// urutan pemeriksaan, dan teks laporan dibuat sama persis supaya hasilnya bisa dibandingkan dengan Swift.
// Dijalankan sebelum nama pelajar diganti (lihat course-loader.ts).
import type { Course, CourseSection, CourseUnit, Example, Exercise, GuideEntry, Lesson } from '@base/entity/course.model';
import { isGraded } from '@base/entity/course.model';
import { correctAnswerText } from './grading.service';

/** Jenis bagian materi yang disembunyikan Mode Anak (teksnya sama dengan `FilterReport.Kind` di iOS). */
export type FilterKind =
  | 'unit tertutup'
  | 'pelajaran percakapan'
  | 'pelajaran tanpa soal tersisa'
  | 'soal'
  | 'kartu materi'
  | 'kartu panduan'
  | 'contoh'
  | 'baris'
  | 'opsi salah'
  | 'ubin pengecoh'
  | 'pasangan'
  | 'subjudul';

/** Semua jenis, urutan sama dengan iOS. */
export const FILTER_KINDS: readonly FilterKind[] = [
  'unit tertutup', 'pelajaran percakapan', 'pelajaran tanpa soal tersisa', 'soal', 'kartu materi', 'kartu panduan',
  'contoh', 'baris', 'opsi salah', 'ubin pengecoh', 'pasangan', 'subjudul',
];

/** Satu bagian yang disembunyikan beserta lokasinya (id pelajaran atau unit). */
export interface FilterItem {
  kind: FilterKind;
  place: string;
  text: string;
}

/** Catatan apa saja yang disembunyikan dari Mode Anak, untuk ditinjau manusia. */
export interface FilterReport {
  items: FilterItem[];
}

/** Unit bertema kerja, sewa rumah, dan bank (daftar tetap, sama dengan iOS). */
const CLOSED_UNITS: ReadonlySet<string> = new Set(['b18', 'b21', 'b26', 'b59', 'b60', 'en-b22', 'en-b29', 'en-b30', 'en-b34', 'en-b36', 'en-b41']);

/** Kata Latin pemicu: dicocokkan per kata utuh beserta bentuk turunannya. */
const LATIN_TRIGGERS = [
  '(me|pe)?rokok', 'smok(e|es|ed|er|ers|ing)', 'cigarettes?',
  'alkohol', 'arak', 'bir', 'alcohol(s|ic)?', 'beers?', 'wines?', 'drunk',
  '(ber)?pacar(an)?', 'kencan', '(ber)?selingkuh', '(boy|girl)friends?', 'dating', 'br(eak|eaks|oke|oken|eaking)[ -]?up',
  'putus(?=\\s*\\(?(hubungan|cinta|dengan\\s+pacar))',
  'gaji(an)?', 'salar(y|ies)', 'wages?',
].join('|');

/** Hanzi pemicu: dicocokkan di mana saja (烟 bukan di 烟花, 酒 bukan di 酒店). */
const HANZI_TRIGGERS = '烟(?!花)|酒(?!店)|[男女]朋友|对象|约会|恋|分手|工资|薪';

/** Kata Jepang pemicu yang tidak tertangkap Hanzi di atas (materi Jepang). */
const KANA_TRIGGERS = 'たばこ|タバコ|ビール|ワイン|おさけ|こいびと|かれし|デート';

/** Pola pemicu. Flag `u` agar `\p{L}` dan huruf Hanzi dibaca benar; `i` mengabaikan besar-kecil huruf. */
const TRIGGERS = new RegExp(`(?<!\\p{L})(${LATIN_TRIGGERS})(ku|mu|nya)?(?!\\p{L})|${HANZI_TRIGGERS}|${KANA_TRIGGERS}`, 'iu');

/** Apakah teks memuat kata yang tidak pantas untuk anak. */
function hasTrigger(text: string): boolean {
  return TRIGGERS.test(text);
}

/** Apakah teks (kata Jepang, arti, dan sebagainya) memuat pemicu daftar saring; dipakai kamus Jepang di Mode Anak. */
export function teksTerlarang(text: string): boolean {
  return hasTrigger(text);
}

/** Sama, untuk beberapa teks sekaligus; yang kosong (undefined) diabaikan. */
function anyTrigger(texts: readonly (string | undefined)[]): boolean {
  return texts.some((t) => t !== undefined && hasTrigger(t));
}

/** Sama, untuk satu contoh kalimat (Hanzi, pinyin, arti). */
function exampleHasTrigger(x: Example): boolean {
  return anyTrigger([x.hz, x.py, x.id]);
}

/** Pengumpul laporan. */
class Reporter {
  readonly items: FilterItem[] = [];

  /** Mencatat satu bagian yang disembunyikan. */
  add(kind: FilterKind, place: string, text: string): void {
    this.items.push({ kind, place, text });
  }
}

/** Salinan soal dengan sebagian kolom diganti; kolom yang tidak diberi (undefined) tetap seperti semula. */
function withFields(e: Exercise, changes: Partial<Exercise>): Exercise {
  const out: Exercise = { ...e };
  for (const [k, v] of Object.entries(changes)) if (v !== undefined) (out as unknown as Record<string, unknown>)[k] = v;
  return out;
}

/** Membuang baris yang memuat kata pemicu; undefined bila tidak ada teks. */
function filterLines(body: string | undefined, place: string, r: Reporter): string | undefined {
  if (body === undefined || !hasTrigger(body)) return body;
  return body
    .split('\n')
    .filter((l) => {
      if (!hasTrigger(l)) return true;
      r.add('baris', place, l);
      return false;
    })
    .join('\n')
    .trim();
}

/** Membuang contoh kalimat yang bermasalah saja. */
function filterExamples(list: readonly Example[] | undefined, place: string, r: Reporter): Example[] | undefined {
  return list?.filter((x) => {
    if (!exampleHasTrigger(x)) return true;
    r.add('contoh', place, [x.hz, x.id].filter((s): s is string => s !== undefined).join(' = '));
    return false;
  });
}

/** Subjudul berupa daftar kata: hanya kata pemicunya yang dibuang. */
function filterSubtitle(s: string, place: string, r: Reporter): string {
  if (!hasTrigger(s)) return s;
  const separator = s.includes('、') ? '、' : ', ';
  const tail = s.endsWith('…') ? '…' : '';
  const words = s.slice(0, s.length - tail.length).split(separator);
  for (const w of words) if (hasTrigger(w)) r.add('subjudul', place, w);
  return words.filter((w) => !hasTrigger(w)).join(separator) + tail;
}

/** Menyaring satu soal. null berarti soal disembunyikan. */
function filterExercise(e: Exercise, place: string, r: Reporter): Exercise | null {
  /** Mencatat alasan soal dibuang, lalu mengembalikan null. */
  const hide = (kind: FilterKind = 'soal'): null => {
    const parts = [e.prompt, e.title, e.question, e.audio, e.type === 'build' ? correctAnswerText(e) : e.options?.[0], e.explanation];
    r.add(kind, place, `[${e.type}] ` + parts.filter((p): p is string => p !== undefined).join(' | '));
    return null;
  };
  switch (e.type) {
    case 'dialog':
      return e;
    case 'info': {
      if (anyTrigger([e.title, e.prompt, e.question, e.questionSub, e.audio, e.explanation])) return hide('kartu materi');
      const body = filterLines(e.body, place, r);
      const examples = filterExamples(e.examples, place, r);
      if ((body ?? '') === '' && (examples ?? []).length === 0) return hide('kartu materi');
      return withFields(e, { body, examples });
    }
    case 'choice':
    case 'listen': {
      const options = e.options ?? [];
      /** Apakah opsi ke-i bermasalah (teks, keterangan, atau audionya). */
      const bad = (i: number): boolean => anyTrigger([options[i], e.optionsSub?.[i], e.optionsAudio?.[i]]);
      if (anyTrigger([e.prompt, e.question, e.questionSub, e.audio, e.explanation]) || options.length === 0 || bad(0)) return hide();
      const keep = options.map((_, i) => i).filter((i) => !bad(i));
      if (keep.length === options.length) return e;
      if (keep.length < 2) return hide();
      options.forEach((o, i) => {
        if (!keep.includes(i)) r.add('opsi salah', place, `${e.question ?? e.audio ?? ''}: ${o}`);
      });
      // Ketiga daftar sejajar, jadi dipotong di posisi yang sama.
      const sejajar = (s: readonly string[] | undefined): string[] | undefined =>
        s?.length === undefined ? undefined : keep.filter((i) => i < s.length).map((i) => s[i]!);
      return withFields(e, { options: keep.map((i) => options[i]!), optionsSub: sejajar(e.optionsSub), optionsAudio: sejajar(e.optionsAudio) });
    }
    case 'build': {
      const answer = e.answer ?? [];
      if (anyTrigger([e.prompt, e.question, e.questionSub, e.audio, e.explanation, answer.join(''), answer.join(' ')])) return hide();
      const tiles = e.distractors;
      if (!tiles || !tiles.some(hasTrigger)) return e;
      for (const t of tiles) if (hasTrigger(t)) r.add('ubin pengecoh', place, `${correctAnswerText(e)}: ${t}`);
      return withFields(e, { distractors: tiles.filter((t) => !hasTrigger(t)) });
    }
    case 'match': {
      if (anyTrigger([e.prompt, e.question, e.questionSub, e.audio, e.explanation])) return hide();
      const pairs = e.pairs ?? [];
      const keep = pairs.filter((p) => !anyTrigger(p));
      if (keep.length === pairs.length) return e;
      if (keep.length < 2) return hide();
      for (const p of pairs) if (anyTrigger(p)) r.add('pasangan', place, p.join(' = '));
      return withFields(e, { pairs: keep });
    }
    case 'write':
      return anyTrigger([e.prompt, e.question, e.questionSub, e.audio, e.explanation, ...(e.answer ?? [])]) ? hide() : e;
    case 'speak':
      return anyTrigger([e.prompt, e.question, e.questionSub, e.audio, e.explanation]) ? hide() : e;
  }
}

/** Menyaring satu pelajaran. Percakapan yang bermasalah membuang seluruh pelajaran. */
function filterLesson(l: Lesson, r: Reporter): Lesson | null {
  // Soal sesudah percakapan bergantung padanya, jadi pelajarannya disembunyikan utuh.
  for (const e of l.exercises) {
    if (e.type !== 'dialog') continue;
    const bad = (e.lines ?? []).find((x) => anyTrigger([x.speaker, x.hz, x.py, x.id]));
    if (bad) {
      r.add('pelajaran percakapan', l.id, `${l.title}: ${bad.hz}`);
      return null;
    }
    if (anyTrigger([e.prompt, e.title, e.body])) {
      r.add('pelajaran percakapan', l.id, l.title);
      return null;
    }
  }
  const exercises = l.exercises.map((e) => filterExercise(e, l.id, r)).filter((e): e is Exercise => e !== null);
  if (!exercises.some(isGraded)) {
    r.add('pelajaran tanpa soal tersisa', l.id, l.title);
    return null;
  }
  return { ...l, subtitle: filterSubtitle(l.subtitle, l.id, r), exercises };
}

/** Menyaring satu unit; unit yang masuk daftar tertutup dibuang seluruhnya. */
function filterUnit(u: CourseUnit, r: Reporter): CourseUnit | null {
  if (CLOSED_UNITS.has(u.id)) {
    r.add('unit tertutup', u.id, `${u.title} · ${u.subtitle} (${u.lessons.length} pelajaran)`);
    return null;
  }
  const lessons = u.lessons.map((l) => filterLesson(l, r)).filter((l): l is Lesson => l !== null);
  if (lessons.length === 0) return null;
  const out: CourseUnit = { ...u, lessons };
  if (u.guide !== undefined) {
    out.guide = u.guide
      .map((g): GuideEntry | null => {
        const body = filterLines(g.body, u.id, r) ?? '';
        const examples = filterExamples(g.examples, u.id, r);
        if (hasTrigger(g.title) || (body === '' && (examples ?? []).length === 0)) {
          r.add('kartu panduan', u.id, g.title);
          return null;
        }
        const entry: GuideEntry = { title: g.title, body };
        if (examples !== undefined) entry.examples = examples;
        return entry;
      })
      .filter((g): g is GuideEntry => g !== null);
  }
  return out;
}

/** Hasil saringan: materi versi anak dan laporan apa saja yang dibuang. */
export interface KidsResult {
  course: Course;
  report: FilterReport;
}

/** Namespace dengan nama sama seperti di iOS (`ContentFilter.kids`, `ContentFilter.hasTrigger`, `ContentFilter.closedUnits`). */
export const ContentFilter = {
  /** Unit yang ditutup di Mode Anak. */
  closedUnits: CLOSED_UNITS,
  /** Apakah teks memuat kata yang tidak pantas untuk anak. */
  hasTrigger,
  /** Menghasilkan materi versi anak beserta laporan apa saja yang dibuang. Materi asli tidak diubah. */
  kids(course: Course): KidsResult {
    const r = new Reporter();
    const sections: CourseSection[] = [];
    for (const s of course.sections) {
      const units = s.units.map((u) => filterUnit(u, r)).filter((u): u is CourseUnit => u !== null);
      if (units.length > 0) sections.push({ ...s, units });
    }
    return { course: { ...course, sections }, report: { items: r.items } };
  },
};
