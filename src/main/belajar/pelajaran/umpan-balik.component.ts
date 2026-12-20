// Panel benar/salah di bawah layar pelajaran. Padanan `FeedbackPanel` di iOS.
import { el } from '@base/helper/util/dom.util';
import { ikon } from '@base/components/ikon.component';
import { tombol } from '@base/components/komponen.component';
import { mdNodes } from '@base/components/markdown.component';
import { panda } from '@base/components/panda.component';
import { adaHanzi } from '@base/helper/util/teks.util';

/** Kalimat pujian bila benar. */
export const PUJIAN = ['Nah, ketahuan!', 'Kena!', 'Tepat.', 'Pas.'] as const;
/** Bila salah dan soalnya akan muncul lagi di akhir. */
export const HAMPIR = 'Hampir. Nanti kita coba lagi.';
/** Bila salah dan tidak diulang lagi. */
export const BELUM_KENA = 'Belum kena. Ini jawabannya.';

/** Bahan panel umpan balik. */
export interface BahanUmpan {
  benar: boolean;
  /** Soal ini akan muncul sekali lagi di akhir pelajaran. */
  akanUlang: boolean;
  /** Teks jawaban benar. */
  jawaban: string;
  penjelasan?: string;
  /** Bilangan acak 0..1 untuk memilih pujian. */
  acak: () => number;
  onLanjut: () => void;
}

/** Judul panel menurut hasil. */
export function judulUmpan(benar: boolean, akanUlang: boolean, pujian: string): string {
  return benar ? pujian : akanUlang ? HAMPIR : BELUM_KENA;
}

/** Membuat panel umpan balik. Judulnya bisa difokuskan (`[data-fokus]`) agar pembaca layar langsung membacakan hasilnya. */
export function panelUmpan(b: BahanUmpan): HTMLElement {
  const pujian = PUJIAN[Math.floor(b.acak() * PUJIAN.length) % PUJIAN.length]!;
  const judul = judulUmpan(b.benar, b.akanUlang, pujian);
  const baris = el('div', { kelas: 'umpan__baris' },
    el('span', { kelas: 'umpan__tanda', 'aria-hidden': 'true' }, ikon(b.benar ? 'periksa' : 'silang', 20)),
    el('h2', { kelas: 'umpan__judul', tabindex: -1, 'data-fokus': true }, el('span', { kelas: 'sr-saja' }, b.benar ? 'Benar. ' : 'Salah. '), judul),
    panda(52, b.benar ? 'senang' : 'berpikir'));
  const akar = el('section', { kelas: `umpan umpan--${b.benar ? 'benar' : 'salah'}`, 'aria-label': b.benar ? 'Jawabanmu benar' : 'Jawabanmu salah' }, baris);
  if (!b.benar && b.jawaban) {
    akar.appendChild(el('div', { kelas: 'umpan__jawaban' }, el('strong', {}, 'Jawaban benar:'), ' ',
      el('span', { kelas: adaHanzi(b.jawaban) ? 'hanzi' : '' }, b.jawaban)));
  }
  if (b.penjelasan) akar.appendChild(el('p', { kelas: 'teks-isi' }, ...mdNodes(b.penjelasan)));
  akar.appendChild(tombol('Lanjut', { onKlik: b.onLanjut }));
  return akar;
}
