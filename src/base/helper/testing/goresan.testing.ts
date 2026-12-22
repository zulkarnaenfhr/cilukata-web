// Pembantu tes matcher: semua aksara nyata (Jepang dan Hanzi kurikulum) serta pengukuran "diterima saat benar,
// ditolak saat urutan salah, ditolak saat terbalik". Gangguan goresan memakai angka acak tetap supaya hasilnya sama.
import type { Titik } from '@base/entity/kamus.model';
import type { BerkasGoresanJa } from '@base/entity/goresan-ja.model';
import { PemuatKamus } from '@resolver/kamus.resolver';
import { GoresanJepang } from '@service/goresan-jepang.service';
import { HanziDB } from '@service/hanzi-db.service';
import { ambilUlang } from '@service/stroke-matcher.service';
import { daftarUnitTulis } from '@service/writing-curriculum.service';
import { panjangGaris } from '../util/goresan.util';
import { kamusNyata } from './kamus.testing';
import { berkasMateri, materiNyata } from './materi.testing';

export interface Aksara {
  ch: string;
  medians: Titik[][];
}

/** Penilai satu goresan pada giliran ke-`ke`. */
export type Terima = (pelajar: readonly Titik[], medians: readonly (readonly Titik[])[], ke: number) => boolean;

/** Semua aksara di `goresan_ja.json`. */
export function aksaraJepang(): Aksara[] {
  const db = new GoresanJepang(berkasMateri('goresan_ja.json') as BerkasGoresanJa, false);
  return [...db.berdata()].map((ch) => ({ ch, medians: db.strokes(ch)!.medians }));
}

/** Semua Hanzi yang bisa dilatih dari daftar unit kursus Mandarin. */
export async function hanziKurikulum(): Promise<Aksara[]> {
  const db = new HanziDB(new PemuatKamus(kamusNyata), false);
  const unit = daftarUnitTulis(materiNyata('mandarin'), await db.hurufBerdata(), false);
  return Promise.all(unit.flatMap((u) => u.chars).map(async (ch) => ({ ch, medians: (await db.strokes(ch))!.medians })));
}

/** Angka acak tetap (mulberry32) dalam -1..1. */
export function acak(benih: number): () => number {
  let s = benih;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return (((t ^ (t >>> 14)) >>> 0) / 4294967296) * 2 - 1;
  };
}

/** Goresan anak yang wajar: geser sampai 40 satuan (±12 px di papan 300 px), ukuran ±10%, getar ±12 satuan per titik. */
export function goyang(median: readonly Titik[], r: () => number): Titik[] {
  const n = Math.max(2, Math.ceil(panjangGaris(median) / 32) + 1);
  const p = ambilUlang(median, n);
  const tengah = { x: p.reduce((j, t) => j + t.x, 0) / n, y: p.reduce((j, t) => j + t.y, 0) / n };
  const dx = r() * 40;
  const dy = r() * 40;
  const k = 1 + r() * 0.1;
  return p.map((t) => ({ x: tengah.x + (t.x - tengah.x) * k + dx + r() * 12, y: tengah.y + (t.y - tengah.y) * k + dy + r() * 12 }));
}

/** Persentase dengan dua angka di belakang koma. */
export const persen = (kena: number, total: number): number => Math.round((kena / Math.max(1, total)) * 10000) / 100;

/** Menjalankan `terima` atas semua aksara. */
export function ukur(aksara: readonly Aksara[], terima: Terima) {
  const r = acak(2026);
  const gagalPersis: string[] = [];
  const n = { persis: 0, goyang: 0, goyangKena: 0, goresan: 0, urutan: 0, urutanTolak: 0, sebelah: 0, sebelahTolak: 0, balik: 0, balikTolak: 0 };
  for (const { ch, medians } of aksara) {
    medians.forEach((m, i) => {
      n.goresan++;
      if (terima(m, medians, i)) n.persis++;
      else gagalPersis.push(`${ch}${i + 1}`);
      for (let c = 0; c < 3; c++) {
        n.goyang++;
        if (terima(goyang(m, r), medians, i)) n.goyangKena++;
      }
      n.balik++;
      if (!terima([...m].reverse(), medians, i)) n.balikTolak++;
      for (let j = i + 1; j < medians.length; j++) {
        const tolak = !terima(medians[j]!, medians, i);
        n.urutan++;
        if (tolak) n.urutanTolak++;
        if (j === i + 1) {
          n.sebelah++;
          if (tolak) n.sebelahTolak++;
        }
      }
    });
  }
  return {
    goresan: n.goresan,
    gagalPersis,
    benarPersis: persen(n.persis, n.goresan),
    benarGoyang: persen(n.goyangKena, n.goyang),
    tolakUrutan: persen(n.urutanTolak, n.urutan),
    tolakUrutanSebelah: persen(n.sebelahTolak, n.sebelah),
    tolakTerbalik: persen(n.balikTolak, n.balik),
  };
}
