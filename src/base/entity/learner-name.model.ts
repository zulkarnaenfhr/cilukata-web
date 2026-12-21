// Nama tokoh utama (pelajar) di materi. Buku memakai "Andi" (安迪, Āndí);
// di aplikasi nama itu diganti dengan nama dari Profil. Padanan `LearnerName` di iOS.
import type { AppLanguage } from './app-language.model';

/** Nama dalam tiga tulisan: Hanzi, pinyin, dan teks Indonesia/Latin. */
export interface LearnerName {
  /** Dipakai di kalimat Hanzi. */
  hz: string;
  /** Dipakai di pinyin. */
  py: string;
  /** Dipakai di teks Indonesia dan di kursus Inggris. */
  id: string;
}

/** Nama bawaan profil; berarti nama belum diatur (materi tetap memakai Andi). */
export const DEFAULT_NAME = 'Pelajar';

/** Nama asli di materi. */
export const ORIGINAL_NAME: LearnerName = { hz: '安迪', py: 'Āndí', id: 'Andi' };

/** True bila nama sama dengan nama asli materi (tidak perlu mengganti apa pun). */
export function isOriginalName(n: LearnerName): boolean {
  return n.hz === ORIGINAL_NAME.hz && n.py === ORIGINAL_NAME.py && n.id === ORIGINAL_NAME.id;
}

/** Pengubah Hanzi menjadi pinyin (tanpa spasi). Disediakan pemanggil; tabelnya dibuat di tugas T15. */
export type PinyinOf = (hanzi: string) => string;

/**
 * Menyusun nama dari isian Profil.
 * @param name nama Latin ("Pelajar" atau kosong = belum diatur, tetap Andi)
 * @param chinese nama Mandarin opsional dalam Hanzi
 * @param pinyinOf pengubah Hanzi ke pinyin; bila tidak ada, pinyin memakai Hanzi apa adanya
 */
export function makeLearnerName(name: string, chinese?: string | null, pinyinOf?: PinyinOf): LearnerName {
  const latin = name.trim();
  const hz = (chinese ?? '').replace(/\s/gu, '');
  const hasLatin = latin !== '' && latin !== DEFAULT_NAME;
  if (!hasLatin && hz === '') return ORIGINAL_NAME;
  const display = hasLatin ? latin : hz;
  if (hz === '') return { hz: display, py: display, id: display };
  const raw = (pinyinOf ? pinyinOf(hz) : hz).replace(/ /g, '');
  // Huruf pertama pinyin dibuat kapital (Lǐmíng).
  const py = raw.charAt(0).toUpperCase() + raw.slice(1);
  return { hz, py, id: display };
}

/** Awalan dan akhiran yang menandai batas kata: bukan huruf, angka, atau garis bawah (setara \b Unicode). */
const BATAS_KIRI = '(?<![\\p{L}\\p{N}_])';
const BATAS_KANAN = '(?![\\p{L}\\p{N}_])';
/** Satu pola untuk semua tulisan nama asli: Hanzi, pinyin, "Andi" sebagai kata utuh, atau アンディ (materi Jepang). */
const POLA_NAMA = new RegExp(`(${ORIGINAL_NAME.hz})|(${ORIGINAL_NAME.py})|${BATAS_KIRI}(${ORIGINAL_NAME.id})${BATAS_KANAN}|アンディ`, 'gu');

/**
 * Mengganti nama Andi di satu teks: Hanzi, pinyin, dan "Andi" sebagai kata utuh.
 * Penggantian dilakukan satu kali jalan, jadi hasil penggantian tidak diganti lagi
 * (nama "Andi Putra" tidak menjadi "Andi Putra Putra"). Tanda `$` atau `{}` di nama tidak diartikan khusus.
 */
export function applyLearnerName(name: LearnerName, text: string): string {
  if (isOriginalName(name)) return text;
  return text.replace(POLA_NAMA, (_semua, hanzi, pinyin) => (hanzi ? name.hz : pinyin ? name.py : name.id));
}

/**
 * Nama tokoh utama seperti tertulis di kolom `speaker` dialog:
 * Hanzi di kursus Mandarin, nama Latin di kursus Inggris dan Jepang.
 */
export function speakerName(name: LearnerName, language: AppLanguage): string {
  return language === 'mandarin' ? name.hz : name.id;
}

/** Paling banyak aksara pada nama Mandarin pelajar. */
export const MAKS_AKSARA_NAMA_MANDARIN = 6;

/** Menyaring isian nama Mandarin: hanya aksara Hanzi (spasi dan huruf lain dibuang), paling banyak 6. Sama dengan iOS. */
export function bersihkanNamaMandarin(teks: string): string {
  return [...teks].filter((c) => /[\u3400-\u9fff]/u.test(c)).slice(0, MAKS_AKSARA_NAMA_MANDARIN).join('');
}
