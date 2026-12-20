// Pembantu kecil menyusun DOM tanpa pustaka. Teks selalu dimasukkan sebagai teks (bukan HTML),
// jadi materi dan nama pelajar tidak bisa menyelipkan tag.

/** Isi yang boleh dimasukkan sebagai anak elemen; null, undefined, dan false diabaikan. */
export type Anak = Node | string | number | null | undefined | false;

/** Atribut: nilai false/undefined/null menghapus atribut, true menjadi atribut kosong. */
export type Atribut = Record<string, string | number | boolean | null | undefined>;

/** Membuat elemen HTML dengan atribut dan anak. `class` ditulis `kelas` agar tidak bentrok dengan kata kunci. */
export function el<K extends keyof HTMLElementTagNameMap>(tag: K, atribut: Atribut = {}, ...anak: Anak[]): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(atribut)) {
    if (v === false || v === null || v === undefined) continue;
    e.setAttribute(k === 'kelas' ? 'class' : k, v === true ? '' : String(v));
  }
  tambah(e, ...anak);
  return e;
}

/** Menambahkan anak ke sebuah elemen. */
export function tambah(induk: Node, ...anak: Anak[]): void {
  for (const a of anak) {
    if (a === null || a === undefined || a === false) continue;
    induk.appendChild(typeof a === 'object' ? a : document.createTextNode(String(a)));
  }
}

/** Mengosongkan elemen. */
export function kosongkan(e: Node): void {
  while (e.firstChild) e.removeChild(e.firstChild);
}

/** Mengganti seluruh isi elemen. */
export function isi(e: Node, ...anak: Anak[]): void {
  kosongkan(e);
  tambah(e, ...anak);
}

/** Memasang pendengar kejadian dan mengembalikan elemennya (supaya bisa dirantai). */
export function pada<E extends HTMLElement>(e: E, kejadian: string, fn: (ev: Event) => void): E {
  e.addEventListener(kejadian, fn);
  return e;
}
