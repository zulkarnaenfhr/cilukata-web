// Memilih tampilan yang sesuai dengan jenis soal. Setiap jenis soal di materi harus punya tampilan di sini
// (tes memeriksa semua jenis yang ada di course.json dan course_en.json).
import type { Exercise, ExerciseType } from '../../models/course';
import { infoSoal } from './info';
import { pilihanSoal } from './pilihan';
import type { KonteksSoal, PembuatTampilan, TampilanSoal } from './tipe';

/** Pembuat tampilan menurut jenis soal. */
export const PEMBUAT: Partial<Record<ExerciseType, PembuatTampilan>> = {
  info: infoSoal,
  choice: pilihanSoal,
  listen: pilihanSoal,
};

/** Jenis soal yang punya tampilan. */
export function jenisBertampilan(): ExerciseType[] {
  return Object.keys(PEMBUAT) as ExerciseType[];
}

/** Membuat tampilan untuk satu soal. */
export function buatTampilanSoal(soal: Exercise, ctx: KonteksSoal): TampilanSoal {
  const pembuat = PEMBUAT[soal.type];
  if (!pembuat) throw new Error(`Jenis soal belum punya tampilan: ${soal.type}`);
  return pembuat(soal, ctx);
}
