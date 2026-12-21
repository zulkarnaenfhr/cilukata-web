// Data halaman Menulis: daftar aksara tiap unit, dan bahan latihan untuk beberapa aksara.
import type { DataGoresan, EntriKamus, InfoHuruf } from '@base/entity/kamus.model';
import type { Session } from '@service/session.service';
import { bisaDilatih, daftarUnitTulis, type UnitTulis } from '@service/writing-curriculum.service';

/** Isi tab Menulis. Kursus Inggris tidak punya aksara. */
export interface DataMenulis {
  unit: UnitTulis[];
  /** Aksara yang punya data goresan (menurut mode). */
  berdata: ReadonlySet<string>;
}

/** Memuat daftar aksara per unit (tanpa data goresan, jadi ringan). */
export async function resolveMenulis(session: Session): Promise<DataMenulis> {
  if (session.language !== 'mandarin') return { unit: [], berdata: new Set() };
  const [course, berdata] = await Promise.all([session.course(), session.kamus.hurufBerdata()]);
  return { unit: daftarUnitTulis(course, berdata, session.modes.restricted), berdata };
}

/** Bahan latihan satu aksara. */
export interface BahanTulis {
  ch: string;
  goresan: DataGoresan;
  info: InfoHuruf;
  entri: EntriKamus | null;
}

/** Memuat bahan latihan untuk aksara di `teks` yang bisa dilatih. */
export async function resolveLatihan(session: Session, teks: string): Promise<BahanTulis[]> {
  const db = session.kamus;
  const aksara = bisaDilatih(teks, await db.hurufBerdata());
  return Promise.all(aksara.map(async (ch) => {
    const [info, goresan, entri] = await Promise.all([db.info(ch), db.strokes(ch), db.bestEntry(ch)]);
    return { ch, info: info!, goresan: goresan!, entri };
  }));
}
