// Pencarian kamus Jepang: kana (hiragana dan katakana dianggap sama), romaji, kanji, dan arti Indonesia atau Inggris.
// Hasil yang persis cocok tampil lebih dulu, lalu yang diawali kata kunci, lalu yang memuat kata kunci; dalam tiap
// kelompok urutan daftar dipertahankan (kata dari pelajaran tampil sebelum kata JMdict).
import type { EntriKataJepang } from '@base/entity/kamus-jepang.model';
import { keHiragana } from './kana.util.mjs';

/** Paling banyak hasil yang ditampilkan; jumlah sebenarnya tetap dilaporkan. */
export const MAKS_HASIL_KAMUS_JEPANG = 50;

/** Hasil pencarian: kata yang ditampilkan dan jumlah seluruh yang cocok. */
export interface HasilKataJepang {
  hasil: EntriKataJepang[];
  jumlah: number;
}

/** Tingkat kecocokan: 0 persis, 1 diawali, 2 memuat; -1 tidak cocok. */
function tingkat(e: EntriKataJepang, q: string, qKana: string): number {
  const kana = keHiragana(e.kana);
  const bidang = [e.tulisan, kana, e.romaji, e.idn.toLowerCase(), e.en.toLowerCase()];
  const persis = e.tulisan === q || kana === qKana || e.romaji === q || e.idn.toLowerCase() === q || e.en.toLowerCase() === q;
  if (persis) return 0;
  if (bidang.some((t) => t.startsWith(q) || t.startsWith(qKana))) return 1;
  if (bidang.some((t) => t.includes(q) || t.includes(qKana))) return 2;
  return -1;
}

/** Mencari kata dalam daftar. Kunci kosong tidak menghasilkan apa pun. */
export function cariKataJepang(daftar: readonly EntriKataJepang[], kunci: string): HasilKataJepang {
  const q = kunci.trim().toLowerCase();
  if (q === '') return { hasil: [], jumlah: 0 };
  const qKana = keHiragana(q);
  const cocok: { e: EntriKataJepang; t: number; i: number }[] = [];
  daftar.forEach((e, i) => {
    const t = tingkat(e, q, qKana);
    if (t >= 0) cocok.push({ e, t, i });
  });
  cocok.sort((a, b) => a.t - b.t || a.i - b.i);
  return { hasil: cocok.slice(0, MAKS_HASIL_KAMUS_JEPANG).map((c) => c.e), jumlah: cocok.length };
}
