// Memilih tampilan yang sesuai dengan jenis soal. Setiap jenis soal di materi harus punya tampilan di sini
// (tes memeriksa semua jenis yang ada di course.json dan course_en.json).
import type { ExerciseType } from '@base/entity/course.model';
import type { ComponentType } from 'react';
import { BicaraSoal } from './bicara-soal.component';
import { InfoSoal } from './info-soal.component';
import { KetikSoal } from './ketik-soal.component';
import { PasangkanSoal } from './pasangkan-soal.component';
import { PercakapanSoal } from './percakapan-soal.component';
import { PilihanSoal } from './pilihan-soal.component';
import { SusunSoal } from './susun-soal.component';
import type { PropsSoal } from './soal.model';

/** Komponen tampilan menurut jenis soal (jenis baru tanpa tampilan tidak lolos typecheck). */
export const PEMBUAT: Record<ExerciseType, ComponentType<PropsSoal>> = {
  info: InfoSoal,
  choice: PilihanSoal,
  listen: PilihanSoal,
  build: SusunSoal,
  match: PasangkanSoal,
  dialog: PercakapanSoal,
  speak: BicaraSoal,
  write: KetikSoal,
};

/** Jenis soal yang punya tampilan. */
export function jenisBertampilan(): ExerciseType[] {
  return Object.keys(PEMBUAT) as ExerciseType[];
}

/** Menggambar satu soal dengan komponen sesuai jenisnya. */
export function SoalView(props: PropsSoal) {
  const Tampilan = PEMBUAT[props.soal.type] as ComponentType<PropsSoal> | undefined;
  if (!Tampilan) throw new Error(`Jenis soal belum punya tampilan: ${props.soal.type}`);
  return <Tampilan {...props} />;
}
