// Data halaman detail satu kata: entri, bacaan lain, aksara penyusun, kalimat contoh, dan kata terkait.
import type { EntriKamus, InfoHuruf, KalimatContoh } from '@base/entity/kamus.model';
import { adaHanzi } from '@base/helper/util/teks.util';
import type { Session } from '@service/session.service';

/** Isi halaman detail kata. */
export interface DataKata {
  entri: EntriKamus;
  lain: EntriKamus[];
  huruf: InfoHuruf[];
  kalimat: KalimatContoh[];
  /** Kata lain yang memuat kata ini (hanya untuk kata sampai 2 aksara, sama dengan iOS). */
  terkait: EntriKamus[];
}

/** Memuat data satu kata. `entri` null bila tidak ada (atau disembunyikan di Mode Anak). */
export async function resolveKata(session: Session, kata: string, id: number): Promise<{ data: DataKata | null }> {
  const db = session.kamus;
  const bacaan = await db.readings(kata);
  const entri = bacaan.find((e) => e.id === id);
  if (!entri) return { data: null };
  const aksara = [...new Set([...entri.simp].filter(adaHanzi))];
  const [huruf, kalimat, terkait] = await Promise.all([
    Promise.all(aksara.map((c) => db.info(c))),
    db.sentences(entri.simp),
    [...entri.simp].length <= 2 ? db.wordsContaining(entri.simp, 20) : Promise.resolve([]),
  ]);
  return { data: { entri, lain: bacaan.filter((e) => e.id !== id), huruf: huruf.filter((h): h is InfoHuruf => h !== null), kalimat, terkait } };
}
