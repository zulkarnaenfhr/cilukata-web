// Label dari data materi dalam bahasa tampilan. Data tidak diubah: penerjemahan hanya saat ditampilkan, jadi aturan
// yang membaca teks aslinya (mis. kartu "Kata baru" untuk kamus Inggris) tetap jalan.
import { LABEL_EN } from './label-en.message';
import { bahasaTampilan } from './tampilan.message';

/** Nomor di "Ulangan 2" (nama unit ulangan di kursus Inggris). */
const ULANGAN = /^Ulangan (\d+)$/;

/** Teks data dalam bahasa tampilan. Yang belum punya padanan ditampilkan apa adanya (bahasa Indonesia). */
export function label(teks: string): string {
  if (bahasaTampilan() !== 'en') return teks;
  if (Object.hasOwn(LABEL_EN, teks)) return LABEL_EN[teks]!;
  return teks.replace(ULANGAN, 'Review $1');
}
