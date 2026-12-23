// Bahasa TAMPILAN aplikasi (teks tombol dan petunjuk): Indonesia atau Inggris. Jangan dicampur dengan bahasa yang
// DIPELAJARI (Mandarin, Inggris, Jepang; lihat `app-language.model.ts`). Nilainya dipasang oleh `TampilanStore`
// saat sesi dibuat dan saat pelajar menggantinya; `pesan()` dan `label()` membacanya di sini.

/** Kode bahasa tampilan; juga dipakai untuk atribut `lang` di <html> dan disimpan di penyimpanan browser. */
export type BahasaTampilan = 'id' | 'en';

/** Semua bahasa tampilan, urutan tampil di pilihan. */
export const SEMUA_BAHASA_TAMPILAN: readonly BahasaTampilan[] = ['id', 'en'];

/** True bila nilai adalah kode bahasa tampilan yang sah. */
export function isBahasaTampilan(nilai: unknown): nilai is BahasaTampilan {
  return nilai === 'id' || nilai === 'en';
}

/** Bahasa tampilan bagi yang belum pernah memilih. */
export const BAHASA_BAWAAN: BahasaTampilan = 'id';

let aktif: BahasaTampilan = BAHASA_BAWAAN;

/** Bahasa tampilan yang sedang dipakai. Bawaan: Indonesia. */
export function bahasaTampilan(): BahasaTampilan {
  return aktif;
}

/** Memasang bahasa tampilan. Hanya dipanggil `TampilanStore` (dan tes). */
export function pakaiBahasaTampilan(bahasa: BahasaTampilan): void {
  aktif = bahasa;
}

/** Kode `Intl` untuk tanggal dan jam menurut bahasa tampilan. */
export function lokalTampilan(): 'id-ID' | 'en-GB' {
  return aktif === 'en' ? 'en-GB' : 'id-ID';
}
