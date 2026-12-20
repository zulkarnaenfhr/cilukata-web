// Bahasa yang sedang dipelajari. Padanan `AppLanguage` di aplikasi iOS.
// Tiap bahasa punya kursus dan kemajuan sendiri (id pelajaran bahasa Inggris berawalan "en-").

/** Dua bahasa yang tersedia. Nilai ini juga yang disimpan di penyimpanan browser. */
export type AppLanguage = 'mandarin' | 'english';

/** Semua bahasa, urutan tampil di pilihan. */
export const ALL_LANGUAGES: readonly AppLanguage[] = ['mandarin', 'english'];

/** Keterangan tetap tiap bahasa. */
export interface LanguageInfo {
  /** Nama yang tampil di layar. */
  name: string;
  /** Berkas kursus di `public/data/`. */
  courseFile: string;
  /** Awalan `key` soal ("zh" atau "en"), sama dengan yang ditulis `salin-materi`. */
  keyPrefix: 'zh' | 'en';
  /** Kode bahasa untuk suara bawaan browser (speechSynthesis). */
  voiceLanguage: string;
  /** Kode bahasa untuk pengenalan ucapan. */
  speechLocale: string;
  /** Label romanisasi di bawah teks: Pinyin atau cara baca. */
  readingLabel: string;
  isEnglish: boolean;
}

const INFO: Record<AppLanguage, LanguageInfo> = {
  mandarin: { name: 'Mandarin', courseFile: 'course.json', keyPrefix: 'zh', voiceLanguage: 'zh-CN', speechLocale: 'zh-CN', readingLabel: 'Pinyin', isEnglish: false },
  english: { name: 'Inggris', courseFile: 'course_en.json', keyPrefix: 'en', voiceLanguage: 'en-US', speechLocale: 'en-US', readingLabel: 'Cara baca', isEnglish: true },
};

/** Keterangan sebuah bahasa. */
export function languageInfo(language: AppLanguage): LanguageInfo {
  return INFO[language];
}

/** True bila teks adalah salah satu nama bahasa yang sah (dipakai saat membaca data tersimpan). */
export function isAppLanguage(value: unknown): value is AppLanguage {
  return value === 'mandarin' || value === 'english';
}
