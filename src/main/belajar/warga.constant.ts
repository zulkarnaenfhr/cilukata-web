// Tuan rumah tiap tingkat: hewan, latar, dan nama tempatnya. Urutannya mengikuti urutan bagian (sama untuk semua bahasa).
import type { NamaLatar, NamaTokoh } from '@base/components/atoms';
import type { Course, Lesson } from '@base/entity/course.model';
import type { KunciPesan } from '@base/helper/message/id.message';

export interface TuanRumah { tokoh: NamaTokoh; /** Nama warganya (sama di semua bahasa tampilan). */ nama: string; latar: NamaLatar; warna: string; tempat: KunciPesan }

export const TUAN_RUMAH: readonly TuanRumah[] = [
  { tokoh: 'kura', nama: 'Kuku', latar: 'kelas', warna: '#D3E3D4', tempat: 'desa.tempat.kura' },
  { tokoh: 'kucing', nama: 'Mimi', latar: 'kedai', warna: '#F1DCC6', tempat: 'desa.tempat.kucing' },
  { tokoh: 'monyet', nama: 'Momo', latar: 'kota', warna: '#F6E3C2', tempat: 'desa.tempat.monyet' },
  { tokoh: 'kelinci', nama: 'Lili', latar: 'taman', warna: '#F0D6CD', tempat: 'desa.tempat.kelinci' },
  { tokoh: 'beruang', nama: 'Bobo', latar: 'kebun', warna: '#D5E2EC', tempat: 'desa.tempat.beruang' },
  { tokoh: 'katak', nama: 'Koko', latar: 'bioskop', warna: '#DCD7EA', tempat: 'desa.tempat.katak' },
];

/** Tuan rumah bagian yang memuat pelajaran itu. */
export function tuanRumah(course: Course, lesson: Pick<Lesson, 'id'>): TuanRumah {
  const i = course.sections.findIndex((s) => s.units.some((u) => u.lessons.some((l) => l.id === lesson.id)));
  return TUAN_RUMAH[Math.max(i, 0) % TUAN_RUMAH.length]!;
}
