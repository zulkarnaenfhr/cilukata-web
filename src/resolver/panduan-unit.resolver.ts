// Pemuat data untuk halaman Panduan unit: materi, lalu unit yang diminta (`temu` null bila tidak ada, mis. unit tertutup di Mode Anak).
import { cariUnit, type TemuanUnit } from '@base/helper/util/unit.util';
import type { Session } from '@service/session.service';

/** Memuat materi dan mencari unit `unitId`. */
export async function resolvePanduanUnit(session: Session, unitId: string): Promise<{ temu: TemuanUnit | null }> {
  return { temu: cariUnit(await session.course(), unitId) };
}
