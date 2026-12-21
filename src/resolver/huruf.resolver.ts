// Data halaman detail satu aksara: keterangan, goresan, bacaan umum, dan kata yang memuatnya.
import type { DataGoresan, EntriKamus, InfoHuruf } from '@base/entity/kamus.model';
import { komponenHuruf } from '@base/entity/kamus.model';
import type { Session } from '@service/session.service';

/** Isi halaman detail aksara. */
export interface DataHuruf {
  info: InfoHuruf;
  goresan: DataGoresan;
  entri: EntriKamus | null;
  kata: EntriKamus[];
  /** Radikal dan komponen yang punya halaman sendiri (bisa diketuk). */
  bisaDibuka: Set<string>;
}

/** Memuat data satu aksara. `data` null bila tidak ada (atau disembunyikan di Mode Anak). */
export async function resolveHuruf(session: Session, ch: string): Promise<{ data: DataHuruf | null }> {
  const db = session.kamus;
  const info = await db.info(ch);
  const goresan = info ? await db.strokes(ch) : null;
  if (!info || !goresan) return { data: null };
  const [entri, kata, berdata] = await Promise.all([db.bestEntry(ch), db.wordsContaining(ch, 25), db.hurufBerdata()]);
  const bisaDibuka = new Set([info.radical ?? '', ...komponenHuruf(info)].filter((c) => c && c !== ch && berdata.has(c)));
  return { data: { info, goresan, entri, kata, bisaDibuka } };
}
