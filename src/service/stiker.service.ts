// Stiker hadiah pelajaran. Tidak disimpan sendiri: dihitung dari pelajaran yang sudah selesai, jadi ikut tersimpan
// ke akun dan cadangan bersama kemajuan. Stiker sebuah pelajaran ditentukan urutannya di materi.

/** Jenis stiker, urutan dipakai untuk membagikannya. */
export const SEMUA_STIKER = ['bambu', 'lampion', 'pangsit', 'layang', 'ikan', 'bintang', 'bumi', 'teh', 'bulan', 'buku', 'roket', 'bunga'] as const;

/** Satu jenis stiker. */
export type JenisStiker = (typeof SEMUA_STIKER)[number];

/** Stiker untuk pelajaran di urutan ke-`posisi` (dari 0). */
export function stikerUntuk(posisi: number): JenisStiker {
  return SEMUA_STIKER[Math.max(0, posisi) % SEMUA_STIKER.length]!;
}

/** Jumlah stiker tiap jenis dari pelajaran yang sudah selesai. */
export function albumStiker<T>(pelajaran: readonly T[], selesai: (p: T) => boolean): Array<{ jenis: JenisStiker; jumlah: number }> {
  const album = SEMUA_STIKER.map((jenis) => ({ jenis, jumlah: 0 }));
  pelajaran.forEach((p, i) => { if (selesai(p)) album[i % SEMUA_STIKER.length]!.jumlah += 1; });
  return album;
}
