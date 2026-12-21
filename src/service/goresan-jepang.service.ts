// Goresan dan keterangan aksara Jepang (kana dan kanji) dari `data/goresan_ja.json`. Data hanya menyimpan garis tengah
// tiap goresan (lihat `tools/bangun-goresan-ja.mjs`); bentuk goresan dibuat di sini lewat `pathPita`.
// Mode Anak membuang aksara yang memuat pemicu daftar saring (sama dengan daftar aksara per unit).
import type { BerkasGoresanJa } from '@base/entity/goresan-ja.model';
import { type DataGoresan, type InfoHuruf, type Titik } from '@base/entity/kamus.model';
import { pathPita } from '@base/helper/util/goresan.util';
import { adaKana, keRomaji } from '@base/helper/util/kana.util.mjs';
import { ContentFilter } from './content-filter.service';

/** Lebar bentuk goresan dalam kotak 1024, kira-kira setebal goresan di data Hanzi. */
const LEBAR_GORESAN = 80;
/** Tinggi kotak asal yang dipakai `TRANSFORM_GORESAN` (y dibalik dari 900 seperti di data Hanzi). */
const TINGGI_ASAL = 900;

/** Larik datar [x0, y0, x1, y1, ...] menjadi titik. */
const bacaGaris = (datar: readonly number[]): Titik[] => {
  const hasil: Titik[] = [];
  for (let i = 0; i + 1 < datar.length; i += 2) hasil.push({ x: datar[i]!, y: datar[i + 1]! });
  return hasil;
};

/** Goresan dan keterangan aksara Jepang menurut mode. */
export class GoresanJepang {
  /** Aksara yang boleh dipakai di mode ini. */
  private readonly boleh: ReadonlySet<string>;

  constructor(private readonly berkas: BerkasGoresanJa, readonly restricted: boolean) {
    this.boleh = new Set(Object.keys(berkas.huruf).filter((c) => !(restricted && ContentFilter.hasTrigger(c))));
  }

  /** Aksara yang punya data goresan dan boleh dipakai di mode ini. */
  berdata(): Set<string> {
    return new Set(this.boleh);
  }

  /** Goresan satu aksara, atau null bila tidak ada data atau disembunyikan di mode ini. */
  strokes(ch: string): DataGoresan | null {
    const garis = this.berkas.huruf[ch];
    if (!garis || !this.boleh.has(ch)) return null;
    const medians = garis.map(bacaGaris);
    // Bentuk dibuat di y ke atas (kebalikan median), lalu `TRANSFORM_GORESAN` membalikkannya lagi saat digambar.
    const outlines = medians.map((m) => pathPita(m.map((t) => ({ x: t.x, y: TINGGI_ASAL - t.y })), LEBAR_GORESAN));
    return { outlines, medians };
  }

  /** Keterangan aksara: bacaan romaji untuk kana (kanji tanpa bacaan) dan jumlah goresan. Null bila tidak ada data. */
  info(ch: string): InfoHuruf | null {
    const data = this.strokes(ch);
    if (!data) return null;
    return { ch, py: adaKana(ch) ? keRomaji(ch) : '', strokeCount: data.medians.length };
  }
}
