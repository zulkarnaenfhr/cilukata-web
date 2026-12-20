// Satu baris contoh (Hanzi, pinyin, arti) dengan tombol suara; dipakai kartu materi dan panduan unit.
import type { Example } from '@base/entity/course.model';
import type { SpeechPort } from '@base/entity/speech-port.model';
import { el } from '@base/helper/util/dom.util';
import { tombolSuara } from './komponen.component';
import { bisaDiucapkan } from '@base/helper/util/teks.util';

/** Pilihan tampilan baris contoh. */
export interface PilihanContoh {
  speech: SpeechPort;
  /** Tampilkan pinyin / cara baca. */
  showPinyin: boolean;
  /** Kursus Inggris: kalimat berhuruf juga bisa dibacakan. */
  kursusInggris: boolean;
  /** Bentuk kartu putih bergaris (kartu materi) atau kotak lembut (panduan). */
  kartu?: boolean;
}

/** Membuat baris contoh. */
export function barisContoh(c: Example, o: PilihanContoh): HTMLElement {
  const teks = el('div', { kelas: 'contoh__teks' }, el('span', { kelas: 'contoh__hz hanzi' }, c.hz));
  if (o.showPinyin && c.py) teks.appendChild(el('span', { kelas: 'contoh__py' }, c.py));
  if (c.id) teks.appendChild(el('span', { kelas: 'contoh__id' }, c.id));
  const baris = el('div', { kelas: o.kartu ? 'contoh contoh--kartu' : 'contoh' });
  if (bisaDiucapkan(c.hz, o.kursusInggris)) baris.appendChild(tombolSuara(o.speech, c.hz, { ukuran: 44 }));
  baris.appendChild(teks);
  return baris;
}
