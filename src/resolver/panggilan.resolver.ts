// Data layar Video Call: naskah, materi sesuai mode, nama pelajar, dan daftar topik beserta status terbukanya.
import type { BahasaIos } from '@base/entity/app-language.model';
import type { LearnerName } from '@base/entity/learner-name.model';
import type { DaftarCerita, DataPanggilan, Tokoh, Topik } from '@base/entity/panggilan.model';
import { topikBebas, topikBercerita, topikDariKursus } from '@service/panggilan.service';
import type { Session } from '@service/session.service';

/** Topik beserta status terbukanya saat ini. */
export interface TopikTampil extends Topik {
  terbuka: boolean;
}

/** Semua yang dibutuhkan hub dan layar telepon. */
export interface MuatanPanggilan {
  bahasa: BahasaIos;
  data: DataPanggilan;
  /** Cerita panjang (hanya kursus Mandarin). */
  cerita: DaftarCerita;
  pelajar: LearnerName;
  tokoh: Tokoh[];
  /** Obrolan bebas; null di Mode Anak. */
  bebas: TopikTampil | null;
  /** Latihan bercerita (hanya kursus Inggris). */
  bercerita: TopikTampil[];
  /** Topik dari unit materi. */
  unit: TopikTampil[];
}

/** Memuat data dan menyusun daftar topik menurut bahasa, mode, dan kemajuan. */
export async function resolvePanggilan(session: Session): Promise<MuatanPanggilan> {
  // Kursus Jepang tidak sampai ke sini (halamannya hanya menampilkan "belum ada").
  const bahasa: BahasaIos = session.language === 'english' ? 'english' : 'mandarin';
  const course = await session.course();
  const { data, cerita } = await session.dataPanggilan();
  const pelajar = await session.pelajar();
  const progress = session.progress;
  const inggris = bahasa === 'english';
  const unit = topikDariKursus(course);
  const ceritaInggris = inggris ? data.ceritaInggris.map(topikBercerita) : [];
  const idCerita = ceritaInggris.map((t) => t.id);
  return {
    bahasa,
    data,
    cerita: inggris ? {} : cerita,
    pelajar,
    tokoh: data.tokoh[bahasa],
    bebas: session.modes.restricted ? null : { ...topikBebas(), terbuka: true },
    bercerita: ceritaInggris.map((t, i) => ({ ...t, terbuka: progress.isStoryUnlocked(idCerita, i) })),
    unit: unit.map((t, i) => ({ ...t, terbuka: progress.isCallUnlocked(unit, i, course) })),
  };
}

/** Topik menurut id; undefined bila tidak ada di bahasa dan mode ini. */
export function cariTopik(muatan: MuatanPanggilan, id: string): TopikTampil | undefined {
  return [muatan.bebas, ...muatan.bercerita, ...muatan.unit].find((t): t is TopikTampil => t?.id === id);
}
