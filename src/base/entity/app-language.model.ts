// Bahasa yang sedang dipelajari. Padanan `AppLanguage` di aplikasi iOS.
// Tiap bahasa punya kursus dan kemajuan sendiri (id pelajaran Inggris berawalan "en-", Jepang "ja-"; bahasa Jepang
// hanya ada di web, lihat docs/06-jepang.md).
import { pesan } from '@base/helper/message/id.message';

/** Bahasa yang tersedia. Nilai ini juga yang disimpan di penyimpanan browser. */
export type AppLanguage = 'mandarin' | 'english' | 'japanese';

/** Semua bahasa, urutan tampil di pilihan. */
export const ALL_LANGUAGES: readonly AppLanguage[] = ['mandarin', 'english', 'japanese'];

/** Bahasa yang juga ada di aplikasi iOS: hanya ini yang punya Video Call dan acuan keluaran Swift. */
export const BAHASA_IOS = ['mandarin', 'english'] as const;
export type BahasaIos = (typeof BAHASA_IOS)[number];

/** Keterangan tetap tiap bahasa. */
export interface LanguageInfo {
  /** Nama yang tampil di layar, dalam bahasa tampilan. */
  name: string;
  /** Berkas kursus di `public/data/`. */
  courseFile: string;
  /** Awalan `key` soal ("zh", "en", "ja"), sama dengan yang ditulis alat materi. */
  keyPrefix: 'zh' | 'en' | 'ja';
  /** Kode bahasa untuk suara bawaan browser (speechSynthesis). */
  voiceLanguage: string;
  /** Kode bahasa untuk pengenalan ucapan. */
  speechLocale: string;
  /** Label romanisasi di bawah teks: Pinyin atau cara baca. */
  readingLabel: string;
  isEnglish: boolean;
  /** Huruf penanda bahasa di cincin target dan di Profil. */
  simbol: string;
  /** Tab yang belum ada untuk bahasa ini (tidak tampil di navigasi). */
  tanpaTab: readonly 'menulis'[];
}

const INFO: Record<AppLanguage, LanguageInfo> = {
  mandarin: { get name() { return pesan('suara.bahasa.mandarin'); }, courseFile: 'course.json', keyPrefix: 'zh', voiceLanguage: 'zh-CN', speechLocale: 'zh-CN', readingLabel: 'Pinyin', isEnglish: false, simbol: '中', tanpaTab: [] },
  english: { get name() { return pesan('suara.bahasa.english'); }, courseFile: 'course_en.json', keyPrefix: 'en', voiceLanguage: 'en-US', speechLocale: 'en-US', get readingLabel() { return pesan('bahasa.caraBaca'); }, isEnglish: true, simbol: 'En', tanpaTab: ['menulis'] },
  japanese: { get name() { return pesan('suara.bahasa.japanese'); }, courseFile: 'course_ja.json', keyPrefix: 'ja', voiceLanguage: 'ja-JP', speechLocale: 'ja-JP', get readingLabel() { return pesan('bahasa.caraBaca'); }, isEnglish: false, simbol: 'あ', tanpaTab: [] },
};

/** Keterangan sebuah bahasa. */
export function languageInfo(language: AppLanguage): LanguageInfo {
  return INFO[language];
}

/** Bahasa sebuah pelajaran menurut awalan id-nya. */
export function bahasaPelajaran(id: string): AppLanguage {
  return id.startsWith('en-') ? 'english' : id.startsWith('ja-') ? 'japanese' : 'mandarin';
}

/** True bila teks adalah salah satu nama bahasa yang sah (dipakai saat membaca data tersimpan). */
export function isAppLanguage(value: unknown): value is AppLanguage {
  return ALL_LANGUAGES.includes(value as AppLanguage);
}
