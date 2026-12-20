// Markdown ringan untuk teks materi: **tebal**, *miring*, ~~coret~~, dan baris baru.
// Hasilnya simpul DOM (bukan string HTML), jadi teks materi tidak bisa menyelipkan tag.
// Padanan `md()` di iOS (tanpa daftar, judul, dan tautan; "• " di awal baris tetap tampil apa adanya).

/** Pola inline, urutan penting: tebal dicari sebelum miring. */
const POLA: ReadonlyArray<{ re: RegExp; tag: 'strong' | 'del' | 'em' }> = [
  { re: /\*\*([^\n]+?)\*\*/, tag: 'strong' },
  { re: /~~([^\n]+?)~~/, tag: 'del' },
  { re: /\*([^*\s](?:[^*\n]*[^*\s])?)\*/, tag: 'em' },
];

/** Mengubah satu baris menjadi simpul: teks biasa dan elemen penekanan (boleh bersarang). */
function inline(teks: string): Node[] {
  const hasil: Node[] = [];
  let sisa = teks;
  while (sisa.length > 0) {
    let awal: { index: number; panjang: number; isi: string; tag: string } | null = null;
    for (const { re, tag } of POLA) {
      const m = re.exec(sisa);
      if (m && (awal === null || m.index < awal.index)) awal = { index: m.index, panjang: m[0].length, isi: m[1]!, tag };
    }
    if (awal === null) {
      hasil.push(document.createTextNode(sisa));
      break;
    }
    if (awal.index > 0) hasil.push(document.createTextNode(sisa.slice(0, awal.index)));
    const e = document.createElement(awal.tag);
    for (const n of inline(awal.isi)) e.appendChild(n);
    hasil.push(e);
    sisa = sisa.slice(awal.index + awal.panjang);
  }
  return hasil;
}

/** Mengubah teks materi menjadi simpul DOM; baris baru menjadi `<br>`. */
export function mdNodes(teks: string): Node[] {
  const hasil: Node[] = [];
  teks.split('\n').forEach((baris, i) => {
    if (i > 0) hasil.push(document.createElement('br'));
    hasil.push(...inline(baris));
  });
  return hasil;
}

/** Teks polos tanpa tanda markdown (untuk label aksesibilitas). */
export function mdPolos(teks: string): string {
  return teks.replace(/\*\*([^\n]+?)\*\*/g, '$1').replace(/~~([^\n]+?)~~/g, '$1').replace(/\*([^*\s](?:[^*\n]*[^*\s])?)\*/g, '$1');
}
