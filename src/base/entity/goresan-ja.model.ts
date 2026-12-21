// Bentuk data goresan Jepang di `public/data/goresan_ja.json` (dibuat `tools/bangun-goresan-ja.mjs` dari KanjiVG).
// Tiap aksara (kana atau kanji yang dipakai pelajaran) punya daftar goresan; tiap goresan larik datar [x0, y0, x1, y1, ...]
// berisi garis tengah dalam kotak 1024 x 1024 dengan y ke bawah, sama dengan `DataGoresan.medians` untuk Hanzi.

/** Versi bentuk berkas (harus sama dengan `FORMAT_GORESAN_JA` di skripnya). */
export const FORMAT_GORESAN_JA = 1;

/** Isi berkas goresan Jepang. */
export interface BerkasGoresanJa {
  format: number;
  /** Keterangan satuan untuk pembaca berkas (bukan dibaca aplikasi). */
  satuan: string;
  huruf: Record<string, number[][]>;
}
