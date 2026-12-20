// Pemuat data untuk halaman Pelajaran: materi, lalu pelajaran yang diminta, memastikan sudah terbuka, dan menunggu
// daftar suara siap (supaya tahu soal dengar bisa dikerjakan atau harus diganti soal baca).
import type { Lesson } from '@base/entity/course.model';
import { cariPelajaran } from '@base/helper/util/unit.util';
import type { Session } from '@service/session.service';

/** Hasil pemuatan pelajaran. */
export type HasilPelajaran =
  | { status: 'tidak-ada' }
  | { status: 'terkunci' }
  | { status: 'siap'; lesson: Lesson };

/** Memuat pelajaran `lessonId`. */
export async function resolvePelajaran(session: Session, lessonId: string): Promise<HasilPelajaran> {
  const course = await session.course();
  const temu = cariPelajaran(course, lessonId);
  if (!temu) return { status: 'tidak-ada' };
  if (!session.progress.isUnlocked(temu.lesson)) return { status: 'terkunci' };
  await session.speech.ready();
  return { status: 'siap', lesson: temu.lesson };
}
