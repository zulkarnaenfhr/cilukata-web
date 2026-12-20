// Soal bicara. Penilaian ucapan (pengenalan suara browser) dibuat di T15; sebelum itu, dan di Mode Anak yang
// mematikan soal bicara, layar pelajaran memakai `adapted` sehingga soal ini hampir tidak pernah tampil. Bila tetap
// tampil (pelajaran yang seluruh soal nilainya hilang), pelajar diminta membaca dengan suara keras tanpa dinilai.
import { el } from '@base/helper/util/dom.util';
import { mdNodes } from '@base/components/markdown.component';
import type { PembuatTampilan } from './soal.model';
import { kartuSoal, petunjuk } from './soal-umum.component';

/** Membuat tampilan soal bicara tanpa penilaian. */
export const bicaraSoal: PembuatTampilan = (soal, ctx) => {
  const akar = el('div', { kelas: 'soal' }, petunjuk(soal.prompt ?? 'Ucapkan kalimat ini'));
  if (soal.question) akar.appendChild(kartuSoal(ctx, { teks: soal.question, sub: soal.questionSub, audio: soal.audio ?? soal.question }));
  if (soal.body) akar.appendChild(el('p', { kelas: 'teks-kedua' }, ...mdNodes(soal.body)));
  akar.appendChild(el('p', { kelas: 'bicara__catatan', role: 'status' },
    'Ucapanmu belum bisa dinilai di sini. Bacakan kalimat ini dengan suara keras, lalu lanjut. Tidak ada nilai yang berkurang.'));
  ctx.ubahDraf({ siap: true, benar: true, jawabanBenar: '' });
  return { el: akar, periksa() {}, destroy() {} };
};
