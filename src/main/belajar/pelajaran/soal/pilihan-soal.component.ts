// Pilihan ganda dan soal dengar. Opsi pertama di data adalah jawaban benar; urutannya diacak saat tampil.
import { correctAnswerText, isCorrectChoice } from '@service/grading.service';
import { el } from '@base/helper/util/dom.util';
import { ikon } from '@base/components/ikon.component';
import { sembunyi, tombolSuara } from '@base/components/komponen.component';
import { adaHanzi } from '@base/helper/util/teks.util';
import type { PembuatTampilan } from './soal.model';
import { kartuSoal, petunjuk } from './soal-umum.component';

/** Satu opsi yang sudah diacak. */
interface Opsi {
  teks: string;
  sub?: string;
  audio?: string;
  benar: boolean;
  tombol: HTMLButtonElement;
}

/** Membuat tampilan pilihan ganda atau dengar. */
export const pilihanSoal: PembuatTampilan = (soal, ctx) => {
  const s = ctx.session;
  const dengar = soal.type === 'listen';
  const akar = el('div', { kelas: 'soal' }, petunjuk(soal.prompt ?? (dengar ? 'Dengarkan, lalu pilih' : 'Pilih jawaban yang benar')));

  if (dengar) {
    const audio = soal.audio ?? '';
    akar.appendChild(el('div', { kelas: 'dengar' },
      tombolSuara(s.speech, audio, { ukuran: 96 }),
      tombolSuara(s.speech, audio, { ukuran: 60, pelan: true })));
    if (s.voiceMissing) akar.appendChild(el('p', { kelas: 'dengar__catatan', role: 'status' }, 'Perangkat ini belum punya suaranya. Coba tebak dari pilihan yang ada.'));
    if (soal.question) akar.appendChild(kartuSoal(ctx, { teks: soal.question, sub: soal.questionSub }));
  } else if (soal.question) {
    akar.appendChild(kartuSoal(ctx, { teks: soal.question, sub: soal.questionSub, audio: soal.audio, besar: true }));
  }

  const dataOpsi = soal.options ?? [];
  // Empat opsi pendek ditata dua kolom dan lebih tinggi, seperti di iOS.
  const rapat = dataOpsi.length === 4 && dataOpsi.every((t) => [...t].length <= 6);
  const daftar = el('ul', { kelas: `opsi-daftar${rapat ? ' opsi-daftar--dua' : ''}`, 'aria-label': 'Pilihan jawaban' });
  const urut = ctx.acak(dataOpsi.map((teks, i) => ({ teks, sub: soal.optionsSub?.[i], audio: soal.optionsAudio?.[i] })));
  const opsi: Opsi[] = urut.map((o) => {
    const hz = adaHanzi(o.teks);
    const tombol = el('button', { type: 'button', kelas: `opsi${rapat ? ' opsi--tinggi' : ''}`, 'data-keadaan': 'normal', 'aria-pressed': 'false' },
      el('span', { kelas: `opsi__teks${hz ? ' opsi__hz hanzi' : ''}` }, o.teks),
      s.showPinyin && o.sub ? el('span', { kelas: 'opsi__sub' }, o.sub) : null,
      el('span', { kelas: 'opsi__tanda', 'aria-hidden': 'true' }));
    daftar.appendChild(el('li', {}, tombol));
    return { ...o, benar: isCorrectChoice(soal, o.teks), tombol };
  });
  akar.appendChild(daftar);

  let terpilih: Opsi | null = null;
  let terkunci = false;
  const keadaan = (o: Opsi, k: string): void => o.tombol.setAttribute('data-keadaan', k);

  for (const o of opsi) {
    o.tombol.addEventListener('click', () => {
      if (terkunci) return;
      terpilih = o;
      for (const x of opsi) { keadaan(x, x === o ? 'terpilih' : 'normal'); x.tombol.setAttribute('aria-pressed', String(x === o)); }
      // Ketuk opsi membacakannya (audio khusus, atau Hanzi) agar pelajar terbiasa dengan bunyinya.
      if (o.audio) s.speech.speakAuto(o.audio);
      else if (adaHanzi(o.teks)) s.speech.speakAuto(o.teks);
      ctx.ubahDraf({ siap: true, benar: o.benar, jawabanBenar: correctAnswerText(soal) });
    });
  }

  // Soal dengar langsung dibacakan sebentar setelah muncul (setelah ketukan "Lanjut", jadi diizinkan browser).
  if (dengar && soal.audio) ctx.tunda(400, () => s.speech.speakAuto(soal.audio!));

  return {
    el: akar,
    periksa() {
      terkunci = true;
      for (const o of opsi) {
        const benarDipilih = o.benar;
        const salahDipilih = terpilih === o && !o.benar;
        if (benarDipilih) keadaan(o, 'benar');
        else if (salahDipilih) keadaan(o, 'salah');
        else keadaan(o, 'nonaktif');
        o.tombol.disabled = true;
        // Benar dan salah tidak hanya dibedakan oleh warna: ada tanda dan teks untuk pembaca layar.
        const tanda = o.tombol.querySelector('.opsi__tanda')!;
        if (benarDipilih) { tanda.replaceChildren(ikon('periksa', 14)); o.tombol.appendChild(sembunyi('Benar')); }
        else if (salahDipilih) { tanda.replaceChildren(ikon('silang', 14)); o.tombol.appendChild(sembunyi('Salah')); }
      }
    },
    destroy() {},
  };
};
