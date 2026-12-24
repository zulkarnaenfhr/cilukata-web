// Label dari data materi dalam bahasa tampilan. Data tidak diubah: penerjemahan hanya saat ditampilkan, jadi aturan
// yang membaca teks aslinya (mis. kartu "Kata baru" untuk kamus Inggris) tetap jalan.
import { LABEL_EN } from './label-en.message';
import { LABEL_EN_SIMAK } from './label-en-simak.message';
import { bahasaTampilan } from './tampilan.message';

/** Nomor di "Ulangan 2" (nama unit ulangan di kursus Inggris). */
const ULANGAN = /^Ulangan (\d+)$/;

/** Judul materi Jepang; kosong sampai `muatLabelJepang()` selesai. */
let jepang: Readonly<Record<string, string>> = {};

/**
 * Memuat tabel judul Jepang sebagai potongan terpisah, supaya berkas awal tidak membesar. Dipanggil pemuat materi
 * bersama kursus Jepang. Bila gagal, judulnya tampil dalam bahasa Indonesia dan materi tetap bisa dipakai.
 */
export async function muatLabelJepang(): Promise<void> {
  try {
    jepang = (await import('./label-en-jepang.message')).LABEL_EN_JEPANG;
  } catch {
    // Dibiarkan: label hanya tampilan.
  }
}

/** Teks data dalam bahasa tampilan. Yang belum punya padanan ditampilkan apa adanya (bahasa Indonesia). */
export function label(teks: string): string {
  if (bahasaTampilan() !== 'en') return teks;
  if (Object.hasOwn(LABEL_EN, teks)) return LABEL_EN[teks]!;
  if (Object.hasOwn(LABEL_EN_SIMAK, teks)) return LABEL_EN_SIMAK[teks]!;
  if (Object.hasOwn(jepang, teks)) return jepang[teks]!;
  return teks.replace(ULANGAN, 'Review $1');
}
