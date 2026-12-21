// Pengolah pinyin untuk pencarian kamus, sama dengan enum `Pinyin` di HanziDB.swift: membuang tanda nada atau membaca
// nomor nada. Kolom pinyin polos di `hanzi.sqlite` (`pyp`) sama dengan `polos(py)` untuk semua 125.264 kata.

/** Vokal bertanda menjadi huruf dasar dan nomor nadanya. */
const TANDA = new Map<string, [string, number]>(
  ([['a', 'āáǎà'], ['e', 'ēéěè'], ['i', 'īíǐì'], ['o', 'ōóǒò'], ['u', 'ūúǔù'], ['v', 'ǖǘǚǜ']] as const)
    .flatMap(([dasar, daftar]) => [...daftar].map((c, i): [string, [string, number]] => [c, [dasar, i + 1]])),
);

/** Huruf saja, tanpa nada dan spasi; ü menjadi v. */
export function polos(teks: string): string {
  let hasil = '';
  for (const c of teks.toLowerCase()) {
    const t = TANDA.get(c);
    if (t) hasil += t[0];
    else if (c === 'ü') hasil += 'v';
    else if (c >= 'a' && c <= 'z') hasil += c;
  }
  return hasil;
}

/** Urutan nada yang tertulis (tanda nada atau angka 1 sampai 4). */
export function nada(teks: string): number[] {
  const hasil: number[] = [];
  for (const c of teks.toLowerCase()) {
    const t = TANDA.get(c);
    if (t) hasil.push(t[1]);
    else if (c >= '1' && c <= '4') hasil.push(Number(c));
  }
  return hasil;
}
