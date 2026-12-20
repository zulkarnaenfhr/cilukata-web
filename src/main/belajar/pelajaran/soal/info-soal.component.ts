// Kartu materi: penjelasan dan contoh. Tidak dinilai, jadi langsung siap dilanjutkan.
import { el } from '@base/helper/util/dom.util';
import { barisContoh } from '@base/components/contoh.component';
import { lencana } from '@base/components/komponen.component';
import { mdNodes } from '@base/components/markdown.component';
import type { PembuatTampilan } from './soal.model';
import { petunjuk } from './soal-umum.component';

/** Membuat tampilan kartu materi. */
export const infoSoal: PembuatTampilan = (soal, ctx) => {
  const s = ctx.session;
  const kepala = el('div', { kelas: 'materi__kepala' }, lencana('Materi baru', 'hadiah', 'lampu'));
  if (soal.title) kepala.appendChild(petunjuk(soal.title));
  const akar = el('div', { kelas: 'soal materi' }, kepala);
  if (soal.body) akar.appendChild(el('div', { kelas: 'materi__kotak' }, ...mdNodes(soal.body)));
  if (soal.examples?.length) {
    const daftar = el('div', { kelas: 'soal materi', role: 'list', 'aria-label': 'Contoh' });
    for (const c of soal.examples) {
      const baris = barisContoh(c, { speech: s.speech, showPinyin: s.showPinyin, kursusInggris: s.language === 'english', kartu: true });
      baris.setAttribute('role', 'listitem');
      daftar.appendChild(baris);
    }
    akar.appendChild(daftar);
  }
  ctx.ubahDraf({ siap: true, benar: true, jawabanBenar: '' });
  return { el: akar, periksa() {}, destroy() {} };
};
