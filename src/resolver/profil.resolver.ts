// Pemuat data untuk halaman Profil: materi bahasa sekarang (untuk menghitung "pelajaran selesai" menurut mode)
// dan tabel pinyin (untuk pratinjau pinyin nama Mandarin). Tabel yang gagal dimuat tidak menghalangi halaman.
import type { Course } from '@base/entity/course.model';
import type { Session } from '@service/session.service';

/** Memuat materi untuk Profil dan mencoba memuat tabel pinyin. Galat memuat materi ditangani pembatas galat. */
export async function resolveProfil(session: Session): Promise<Course> {
  await session.loadPinyin();
  return session.course();
}
