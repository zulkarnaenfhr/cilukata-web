// Tipe materi kursus: isi `course.json`, `course_en.json`, dan `course_ja*.json`.
// Susunannya Course > CourseSection > CourseUnit > Lesson > Exercise (sama dengan Course.swift di iOS).
// Materi hanya dibaca; jangan diubah setelah dimuat (pemuat membuat salinan baru bila perlu mengganti nama).

/** Akar materi. */
export interface Course {
  title: string;
  sections: CourseSection[];
  /** Berkas tingkat lanjut yang digabung pemuat di belakang `sections` (materi Jepang). */
  lanjutan?: { berkas: string; versi: string }[];
}

/** Satu "Bagian" buku (mis. Bagian 1 - Fondasi). */
export interface CourseSection {
  id: string;
  title: string;
  zh?: string;
  subtitle: string;
  /** Tingkat CEFR (mis. "B1"), hanya kursus Inggris. */
  level?: string;
  units: CourseUnit[];
}

/** Satu unit; ditampilkan sebagai spanduk berwarna di peta. */
export interface CourseUnit {
  id: string;
  title: string;
  zh?: string;
  guide?: GuideEntry[];
  subtitle: string;
  /** Warna heksadesimal dari materi. */
  color: string;
  lessons: Lesson[];
}

/** Satu pelajaran: daftar soal yang dikerjakan dalam satu sesi. */
export interface Lesson {
  id: string;
  title: string;
  subtitle: string;
  /** Nama ikon (SF Symbol di iOS); layar web memetakan sendiri. */
  icon: string;
  exercises: Exercise[];
}

/** Jenis soal. Menentukan tampilan dan cara menilai jawaban. */
export type ExerciseType = 'info' | 'choice' | 'listen' | 'build' | 'match' | 'dialog' | 'speak' | 'write';

/** Catatan panduan unit (tata bahasa dan budaya). */
export interface GuideEntry {
  title: string;
  body: string;
  examples?: Example[];
}

/** Satu baris percakapan: pembicara, kalimat, pinyin, dan terjemahan. */
export interface DialogLine {
  speaker: string;
  hz: string;
  py: string;
  id: string;
}

/** Contoh kalimat di kartu materi. */
export interface Example {
  hz: string;
  py?: string;
  id?: string;
}

/** Satu soal atau kartu materi. Kolom yang terisi tergantung `type`. */
export interface Exercise {
  type: ExerciseType;
  /** Sidik tetap soal (dibuat `salin-materi`), dipakai buku kesalahan. Tidak berubah karena ganti nama atau mode. */
  key?: string;

  // umum
  prompt?: string;
  question?: string;
  questionSub?: string;
  /** Teks yang diucapkan suara bawaan. */
  audio?: string;
  explanation?: string;

  // choice / listen: opsi pertama = jawaban benar (diacak saat tampil)
  options?: string[];
  optionsSub?: string[];
  optionsAudio?: string[];

  // build: ubin jawaban berurutan. write: jawaban ketik yang diterima (yang pertama ditampilkan).
  answer?: string[];
  distractors?: string[];

  // speak (Jepang): cara tulis lain yang boleh dikembalikan pengenal suara (mis. bacaan kana, kanji)
  accept?: string[];

  // match: [[kiri, kanan], ...]
  pairs?: string[][];

  // info
  title?: string;
  body?: string;
  examples?: Example[];

  // dialog
  lines?: DialogLine[];
}

/** Semua pelajaran berurutan; dipakai untuk menentukan pelajaran yang terbuka. */
export function allLessons(course: Course): Lesson[] {
  return course.sections.flatMap((s) => s.units.flatMap((u) => u.lessons));
}

/** True bila soal dinilai (kartu materi dan dialog tidak dinilai). */
export function isGraded(e: Exercise): boolean {
  return e.type !== 'info' && e.type !== 'dialog';
}

/** True bila jawaban salah soal ini dicatat. Soal pasangkan tidak punya "jawaban salah". */
export function isRecorded(e: Exercise): boolean {
  return isGraded(e) && e.type !== 'match';
}
