// Data layar Video Call: naskah, materi sesuai mode, nama pelajar, dan daftar topik beserta status terbukanya.
import { label } from '@base/helper/message/label.message';
import { applyLearnerName, type LearnerName } from '@base/entity/learner-name.model';
import type { AppLanguage } from '@base/entity/app-language.model';
import type { DaftarCerita, DataPanggilan, Tokoh, Topik } from '@base/entity/panggilan.model';
import { topikBebas, topikBercerita, topikDariKursus } from '@service/panggilan.service';
import type { Session } from '@service/session.service';

/** Topik beserta status terbukanya saat ini. */
export interface TopikTampil extends Topik {
  terbuka: boolean;
}

/** Semua yang dibutuhkan hub dan layar telepon. */
export interface MuatanPanggilan {
  bahasa: AppLanguage;
  data: DataPanggilan;
  /** Cerita panjang (hanya kursus Mandarin). */
  cerita: DaftarCerita;
  pelajar: LearnerName;
  tokoh: Tokoh[];
  /** Obrolan bebas (Mandarin, Mode Dewasa); null di Mode Anak dan di bahasa lain. */
  bebas: TopikTampil | null;
  /** Latihan bercerita (hanya kursus Inggris). */
  bercerita: TopikTampil[];
  /** Topik dari unit materi (Jepang: dari `panggilan_ja.json`). */
  unit: TopikTampil[];
}

/** Topik Jepang dengan nama pelajar dipasang, seperti kursus lain: kalimatnya memakai nama dari Profil. */
function topikJepangUntuk(data: DataPanggilan, pelajar: LearnerName): Topik[] {
  const ganti = (teks: string) => applyLearnerName(pelajar, teks);
  return data.topikJepang.map((t) => ({
    ...t,
    judul: label(t.judul),
    keterangan: label(t.keterangan),
    percakapan: t.percakapan.map((dialog) => dialog.map((l) => ({ speaker: ganti(l.speaker), hz: ganti(l.hz), py: ganti(l.py), id: ganti(l.id) }))),
  }));
}

/** Memuat data dan menyusun daftar topik menurut bahasa, mode, dan kemajuan. */
export async function resolvePanggilan(session: Session): Promise<MuatanPanggilan> {
  const bahasa = session.language;
  const course = await session.course();
  const { data, cerita } = await session.dataPanggilan();
  const pelajar = await session.pelajar();
  const progress = session.progress;
  const inggris = bahasa === 'english';
  const jepang = bahasa === 'japanese';
  const unit = jepang ? topikJepangUntuk(data, pelajar) : topikDariKursus(course);
  const ceritaInggris = inggris ? data.ceritaInggris.map(topikBercerita) : [];
  const idCerita = ceritaInggris.map((t) => t.id);
  return {
    bahasa,
    data,
    cerita: bahasa === 'mandarin' ? cerita : {},
    pelajar,
    tokoh: data.tokoh[bahasa],
    bebas: session.modes.restricted || jepang ? null : { ...topikBebas(), terbuka: true },
    bercerita: ceritaInggris.map((t, i) => ({ ...t, terbuka: progress.isStoryUnlocked(idCerita, i) })),
    unit: unit.map((t, i) => ({ ...t, terbuka: progress.isCallUnlocked(unit, i, course) })),
  };
}

/** Topik menurut id; undefined bila tidak ada di bahasa dan mode ini. */
export function cariTopik(muatan: MuatanPanggilan, id: string): TopikTampil | undefined {
  return [muatan.bebas, ...muatan.bercerita, ...muatan.unit].find((t): t is TopikTampil => t?.id === id);
}
