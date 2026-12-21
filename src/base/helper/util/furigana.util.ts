// Furigana untuk kalimat Jepang di Video Call. Format sama dengan materi Jepang: kanji diikuti bacaan kana di kurung
// siku, mis. `私[わたし]は学生[がくせい]です。`. Tulisan (tanpa bacaan) dipakai untuk menilai jawaban; bacaan kana
// dipakai untuk dibacakan suara; bagian yang dipecah dipakai untuk menampilkan furigana di atas kanji.

/** Satu bagian kalimat: teks biasa, atau kanji dengan bacaannya. */
export interface BagianFurigana {
  teks: string;
  baca?: string;
}

/** Kanji (termasuk 々) yang diikuti bacaan di kurung siku. */
const POLA = /([\u3400-\u9fff々]+)\[([^[\]]+)\]/gu;

/** Memecah kalimat menjadi bagian biasa dan bagian berfurigana, berurutan. */
export function pecahFurigana(hz: string): BagianFurigana[] {
  const hasil: BagianFurigana[] = [];
  let akhir = 0;
  for (const m of hz.matchAll(POLA)) {
    if (m.index > akhir) hasil.push({ teks: hz.slice(akhir, m.index) });
    hasil.push({ teks: m[1]!, baca: m[2]! });
    akhir = m.index + m[0].length;
  }
  if (akhir < hz.length) hasil.push({ teks: hz.slice(akhir) });
  return hasil;
}

/** Tulisan kalimat tanpa bacaan: 私は学生です。 (dipakai untuk menilai dan untuk contoh jawaban biasa). */
export function tulisanJepang(hz: string): string {
  return hz.replace(POLA, '$1');
}

/** Bacaan kana kalimat: わたしはがくせいです。 (dipakai untuk menilai dan untuk dibacakan suara). */
export function bacaanJepang(hz: string): string {
  return hz.replace(POLA, '$2');
}
