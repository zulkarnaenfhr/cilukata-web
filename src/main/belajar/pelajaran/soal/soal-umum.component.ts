// Bagian tampilan soal yang dipakai beberapa jenis: petunjuk soal dan kartu pertanyaan.
import { el } from '@base/helper/util/dom.util';
import { tombolSuara } from '@base/components/komponen.component';
import { mdNodes } from '@base/components/markdown.component';
import { adaHanzi } from '@base/helper/util/teks.util';
import type { KonteksSoal } from './soal.model';

/** Petunjuk soal (mendukung markdown). Judul tingkat 2; fokus pembaca layar mendarat di sini saat soal muncul. */
export function petunjuk(teks: string): HTMLElement {
  return el('h2', { kelas: 'soal__petunjuk', tabindex: -1, 'data-fokus': true }, ...mdNodes(teks));
}

/** Pilihan kartu pertanyaan. */
export interface PilihanKartu {
  /** Teks pertanyaan. */
  teks: string;
  /** Pinyin atau cara baca di bawahnya. */
  sub?: string;
  /** Teks yang dibacakan tombol suara di sisi kiri kartu (bila ada). */
  audio?: string;
  /** Ukuran besar untuk Hanzi pendek (pilihan ganda). */
  besar?: boolean;
}

/** Kartu putih berisi teks pertanyaan, pinyin (bila diaktifkan), dan tombol suara. */
export function kartuSoal(ctx: KonteksSoal, o: PilihanKartu): HTMLElement {
  const hanzi = adaHanzi(o.teks);
  const besar = o.besar && hanzi && [...o.teks].length <= 6;
  const isi = el('div', { kelas: 'kartu-soal__teks' },
    el('span', { kelas: `kartu-soal__isi${hanzi ? ' kartu-soal__isi--hanzi hanzi' : ''}${besar ? ' kartu-soal__isi--besar' : ''}` }, o.teks));
  if (ctx.session.showPinyin && o.sub) isi.appendChild(el('span', { kelas: 'kartu-soal__sub' }, o.sub));
  return el('div', { kelas: 'kartu-soal' }, o.audio ? tombolSuara(ctx.session.speech, o.audio, { ukuran: 44 }) : null, isi);
}
