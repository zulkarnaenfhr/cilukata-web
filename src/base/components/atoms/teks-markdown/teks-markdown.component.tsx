// Teks materi dengan markdown ringan: **tebal**, *miring*, ~~coret~~, dan baris baru.
// Hasilnya elemen React (bukan string HTML), jadi teks materi tidak bisa menyelipkan tag.
// Padanan `md()` di iOS (tanpa daftar, judul, dan tautan; "• " di awal baris tetap tampil apa adanya).
import { POLA_MARKDOWN } from '@base/helper/util/markdown.util';
import { Fragment, createElement, type ReactNode } from 'react';

/** Mengubah satu baris menjadi simpul: teks biasa dan elemen penekanan (boleh bersarang). */
function inline(teks: string): ReactNode[] {
  const hasil: ReactNode[] = [];
  let sisa = teks;
  while (sisa.length > 0) {
    let awal: { index: number; panjang: number; isi: string; tag: 'strong' | 'del' | 'em' } | null = null;
    for (const { re, tag } of POLA_MARKDOWN) {
      const m = re.exec(sisa);
      if (m && (awal === null || m.index < awal.index)) awal = { index: m.index, panjang: m[0].length, isi: m[1]!, tag };
    }
    if (awal === null) {
      hasil.push(sisa);
      break;
    }
    if (awal.index > 0) hasil.push(sisa.slice(0, awal.index));
    hasil.push(createElement(awal.tag, { key: hasil.length }, ...inline(awal.isi)));
    sisa = sisa.slice(awal.index + awal.panjang);
  }
  return hasil;
}

/** Mengubah teks materi menjadi simpul React; baris baru menjadi `<br>`. */
export function mdNodes(teks: string): ReactNode[] {
  const hasil: ReactNode[] = [];
  teks.split('\n').forEach((baris, i) => {
    if (i > 0) hasil.push(<br key={`br${i}`} />);
    hasil.push(<Fragment key={`b${i}`}>{inline(baris)}</Fragment>);
  });
  return hasil;
}

/** Menampilkan teks materi dengan markdown ringan. */
export function TeksMarkdown({ teks }: { teks: string }) {
  return <>{mdNodes(teks)}</>;
}
