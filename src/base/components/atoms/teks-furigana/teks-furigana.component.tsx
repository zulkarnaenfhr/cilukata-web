// Teks Jepang dengan furigana: kanji dengan bacaan kana di kurung siku (漢字[かな]) tampil dengan <ruby>.
// Teks tanpa kurung (mis. Hanzi Mandarin) tampil apa adanya, jadi aman dipakai untuk semua bahasa.
import { Fragment } from 'react';
import { pecahFurigana } from '@base/helper/util/furigana.util';

/** Pilihan teks berfurigana. */
export interface PropsTeksFurigana {
  teks: string;
}

/** Teks dengan furigana di atas kanjinya. */
export function TeksFurigana({ teks }: PropsTeksFurigana) {
  return (
    <>
      {pecahFurigana(teks).map((b, i) => (b.baca !== undefined
        ? <ruby key={i}>{b.teks}<rt>{b.baca}</rt></ruby>
        : <Fragment key={i}>{b.teks}</Fragment>))}
    </>
  );
}
