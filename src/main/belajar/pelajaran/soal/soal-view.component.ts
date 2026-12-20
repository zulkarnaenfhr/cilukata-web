// Memilih tampilan yang sesuai dengan jenis soal. Setiap jenis soal di materi harus punya tampilan di sini
// (tes memeriksa semua jenis yang ada di course.json dan course_en.json).
import type { Exercise, ExerciseType } from '@base/entity/course.model';
import { bicaraSoal } from './bicara-soal.component';
import { infoSoal } from './info-soal.component';
import { pasangkanSoal } from './pasangkan-soal.component';
import { percakapanSoal } from './percakapan-soal.component';
import { pilihanSoal } from './pilihan-soal.component';
import { susunSoal } from './susun-soal.component';
import type { KonteksSoal, PembuatTampilan, TampilanSoal } from './soal.model';

/** Pembuat tampilan menurut jenis soal. */
export const PEMBUAT: Record<ExerciseType, PembuatTampilan> = {
  info: infoSoal,
  choice: pilihanSoal,
  listen: pilihanSoal,
  build: susunSoal,
  match: pasangkanSoal,
  dialog: percakapanSoal,
  speak: bicaraSoal,
};

/** Jenis soal yang punya tampilan. */
export function jenisBertampilan(): ExerciseType[] {
  return Object.keys(PEMBUAT) as ExerciseType[];
}

/** Membuat tampilan untuk satu soal. */
export function buatTampilanSoal(soal: Exercise, ctx: KonteksSoal): TampilanSoal {
  const pembuat = PEMBUAT[soal.type] as PembuatTampilan | undefined;
  if (!pembuat) throw new Error(`Jenis soal belum punya tampilan: ${soal.type}`);
  return pembuat(soal, ctx);
}
