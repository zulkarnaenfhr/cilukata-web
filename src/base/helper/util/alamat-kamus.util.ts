// Alamat halaman kamus dan menulis. Aksara disandikan supaya aman di alamat `#/...`.

/** Detail satu kata (id membedakan kata yang tulisan dan bacaannya sama). */
export const alamatKata = (e: { simp: string; id: number }): string => `/kamus/kata/${encodeURIComponent(e.simp)}/${e.id}`;
/** Detail satu aksara. */
export const alamatHuruf = (ch: string): string => `/kamus/huruf/${encodeURIComponent(ch)}`;
/** Latihan menulis satu aksara (bebas memilih tahap). */
export const alamatTulis = (ch: string): string => `/menulis/huruf/${encodeURIComponent(ch)}`;
/** Sesi terpandu untuk beberapa aksara. */
export const alamatLatihan = (aksara: string): string => `/menulis/latihan/${encodeURIComponent(aksara)}`;
