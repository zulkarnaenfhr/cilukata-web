// Pembantu teks untuk tampilan: mengenali Hanzi, kana, dan teks yang layak dibacakan suara.
import { bahasaTampilan } from '@base/helper/message/tampilan.message';
import { adaKana } from './kana.util.mjs';

export { adaKana };

/** True bila teks memuat aksara Han (termasuk blok perluasan A), sama dengan `hasHanzi` di iOS. */
export function adaHanzi(teks: string): boolean {
  for (const ch of teks) {
    const k = ch.codePointAt(0)!;
    if ((k >= 0x4e00 && k <= 0x9fff) || (k >= 0x3400 && k <= 0x4dbf)) return true;
  }
  return false;
}

/** True bila teks memuat aksara Han atau kana (tulisan Mandarin atau Jepang). */
export function adaAksara(teks: string): boolean {
  return adaHanzi(teks) || adaKana(teks);
}

/** Hanya huruf tulisan Mandarin atau Jepang (termasuk ー dan 々), tanpa spasi, tanda baca, angka, dan huruf latin. */
export function hurufTulis(teks: string): string {
  return [...teks].filter((c) => /\p{L}/u.test(c) && /[\p{scx=Han}\p{scx=Hiragana}\p{scx=Katakana}]/u.test(c)).join('');
}

/** Teks bahasa yang dipelajari yang layak dibacakan: Hanzi, kana, atau kalimat berhuruf di kursus Inggris. */
export function bisaDiucapkan(teks: string, kursusInggris: boolean): boolean {
  return adaAksara(teks) || (kursusInggris && /\p{L}/u.test(teks));
}

/** Angka dengan pemisah ribuan menurut bahasa tampilan: titik (Indonesia) atau koma (Inggris). */
export function angka(n: number): string {
  return Math.trunc(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, bahasaTampilan() === 'en' ? ',' : '.');
}
