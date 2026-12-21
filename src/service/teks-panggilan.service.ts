// Aturan teks kecil untuk Video Call (murni, mudah diuji). Padanan `CallReplyRules` dan `TypedAnswer` di iOS;
// hanya bagian yang dipakai mesin tanpa AI.
import type { SpeechGrader } from './speech-grader.service';

/** Paling banyak huruf jawaban ketik di Mode Anak (sama dengan iOS). */
export const MAKS_JAWABAN = 200;

/** Jawaban yang hanya berisi tanda baca, spasi, atau emoji dianggap kosong. */
export function jawabanKosong(teks: string): boolean {
  return !/[\p{L}\p{N}]/u.test(teks);
}

/** Menebak apakah kalimat itu pertanyaan (Mandarin). */
export function sepertiTanya(teks: string): boolean {
  if (teks.includes('？') || teks.includes('?')) return true;
  return ['吗', '呢', '什么', '多少', '几点', '几口', '几个', '几岁', '哪', '怎么', '谁', '多大', '为什么'].some((k) => teks.includes(k));
}

/** Pelajar minta diulang (Mandarin, Inggris, atau Jepang). Daftar Mandarin dan Inggris disalin dari iOS lewat `panggilan.json`; Jepang dari `panggilan_ja.json`. */
export function mintaUlang(teks: string, daftar: { zh: readonly string[]; en: readonly string[]; ja?: readonly string[] }): boolean {
  if (daftar.zh.some((k) => teks.includes(k))) return true;
  if (daftar.ja?.some((k) => teks.includes(k))) return true;
  const kecil = teks.toLowerCase();
  return daftar.en.some((k) => kecil.includes(k)) || kecil.replace(/^[\p{P}\s]+|[\p{P}\s]+$/gu, '') === 'sorry';
}

/** Huruf pinyin saja: nada, spasi, tanda baca, dan huruf besar diabaikan; ü, v, dan u dianggap sama. */
export function normalisasiPinyin(teks: string): string {
  return teks.normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^\p{L}]/gu, '').replace(/v/g, 'u');
}

/** Ketikan pinyin sama bunyinya dengan kalimat Hanzi (atau dengan pinyin yang tertulis di naskah). */
export function isPinyin(ketik: string, hz: string, py: string, penilai: SpeechGrader): boolean {
  const diketik = normalisasiPinyin(ketik);
  if (diketik === '') return false;
  // Kalimat berhuruf Latin (nama) dibaca apa adanya; selain itu per suku kata (angka dibaca sebagai kata).
  const terhitung = /[A-Za-z]/.test(hz) ? penilai.pinyin(hz) : penilai.syllables(hz).join('');
  return [py, terhitung].some((x) => normalisasiPinyin(x) === diketik);
}
