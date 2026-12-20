// Pembantu teks untuk tampilan: mengenali Hanzi dan teks yang layak dibacakan suara.

/** True bila teks memuat aksara Han (termasuk blok perluasan A), sama dengan `hasHanzi` di iOS. */
export function adaHanzi(teks: string): boolean {
  for (const ch of teks) {
    const k = ch.codePointAt(0)!;
    if ((k >= 0x4e00 && k <= 0x9fff) || (k >= 0x3400 && k <= 0x4dbf)) return true;
  }
  return false;
}

/** Teks bahasa yang dipelajari yang layak dibacakan: Hanzi, atau kalimat berhuruf di kursus Inggris. */
export function bisaDiucapkan(teks: string, kursusInggris: boolean): boolean {
  return adaHanzi(teks) || (kursusInggris && /\p{L}/u.test(teks));
}

/** Angka dengan pemisah ribuan Indonesia (titik). */
export function angka(n: number): string {
  return Math.trunc(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}
