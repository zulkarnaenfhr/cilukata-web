// Pemuat data untuk halaman Peta belajar: materi bahasa sekarang, disaring menurut mode dan dengan nama pelajar.
import type { Course } from '@base/entity/course.model';
import type { Session } from '@service/session.service';

/** Memuat materi untuk peta. Galat dimuat ditangani pembatas galat di kerangka aplikasi. */
export function resolvePeta(session: Session): Promise<Course> {
  return session.course();
}
