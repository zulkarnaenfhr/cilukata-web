// Menyusun kalimat dari potongan kata (ubin). Ketuk ubin di bawah untuk memasukkannya ke susunan, ketuk lagi di
// susunan untuk mengeluarkannya. Spasi diabaikan saat menilai (lihat `isCorrectTiles`).
import { correctAnswerText, hasCommonHanzi, isCorrectTiles } from '@service/grading.service';
import { el } from '@base/helper/util/dom.util';
import { sembunyi } from '@base/components/komponen.component';
import { bisaDiucapkan } from '@base/helper/util/teks.util';
import type { PembuatTampilan } from './soal.model';
import { kartuSoal, petunjuk } from './soal-umum.component';

/** Satu ubin: teks dan tombolnya (satu di bank, satu di susunan bila terpakai). */
interface Ubin {
  teks: string;
  bank: HTMLButtonElement;
  /** Tombol di area susunan; ada hanya selama ubin dipakai. */
  dipasang: HTMLButtonElement | null;
}

/** Membuat tampilan soal susun kalimat. */
export const susunSoal: PembuatTampilan = (soal, ctx) => {
  const s = ctx.session;
  const inggris = s.language === 'english';
  const akar = el('div', { kelas: 'soal' }, petunjuk(soal.prompt ?? 'Susun terjemahannya'));
  if (soal.question) akar.appendChild(kartuSoal(ctx, { teks: soal.question, sub: soal.questionSub, audio: soal.audio }));

  const jawab = el('div', { kelas: 'susun__jawab', role: 'group', 'aria-label': 'Susunan jawabanmu', 'aria-live': 'polite' });
  const bank = el('div', { kelas: 'susun__bank', role: 'group', 'aria-label': 'Pilihan kata' });
  akar.append(jawab, bank);

  const dipakai: Ubin[] = [];
  let terkunci = false;
  const semua: Ubin[] = ctx.acak([...(soal.answer ?? []), ...(soal.distractors ?? [])]).map((teks) => {
    const tombol = el('button', { type: 'button', kelas: 'opsi ubin hanzi', 'data-keadaan': 'normal' }, el('span', { kelas: 'opsi__teks' }, teks));
    bank.appendChild(tombol);
    return { teks, bank: tombol, dipasang: null };
  });

  /** Melaporkan susunan sekarang ke layar pelajaran. */
  const lapor = (): void => {
    ctx.ubahDraf({ siap: dipakai.length > 0, benar: isCorrectTiles(soal, dipakai.map((u) => u.teks)), jawabanBenar: correctAnswerText(soal) });
  };

  /** Memasukkan ubin dari bank ke susunan. */
  const masuk = (u: Ubin): void => {
    if (terkunci || u.dipasang) return;
    if (bisaDiucapkan(u.teks, inggris)) s.speech.speakAuto(u.teks);
    const t = el('button', { type: 'button', kelas: 'opsi ubin hanzi', 'data-keadaan': 'normal', 'aria-label': `${u.teks}, ketuk untuk mengeluarkan` }, el('span', { kelas: 'opsi__teks' }, u.teks));
    t.addEventListener('click', () => keluar(u));
    u.dipasang = t;
    u.bank.setAttribute('data-keadaan', 'hantu');
    u.bank.disabled = true;
    u.bank.setAttribute('aria-hidden', 'true');
    dipakai.push(u);
    jawab.appendChild(t);
    lapor();
  };

  /** Mengembalikan ubin dari susunan ke bank. */
  const keluar = (u: Ubin): void => {
    if (terkunci || !u.dipasang) return;
    u.dipasang.remove();
    u.dipasang = null;
    dipakai.splice(dipakai.indexOf(u), 1);
    u.bank.setAttribute('data-keadaan', 'normal');
    u.bank.disabled = false;
    u.bank.removeAttribute('aria-hidden');
    lapor();
  };

  for (const u of semua) u.bank.addEventListener('click', () => masuk(u));

  return {
    el: akar,
    periksa() {
      terkunci = true;
      const benar = isCorrectTiles(soal, dipakai.map((u) => u.teks));
      for (const u of dipakai) {
        u.dipasang!.setAttribute('data-keadaan', benar ? 'benar' : 'salah');
        u.dipasang!.disabled = true;
      }
      for (const u of semua) u.bank.disabled = true;
      jawab.appendChild(sembunyi(benar ? 'Susunanmu benar' : 'Susunanmu salah'));
      // Jawaban benar dibacakan sebentar setelah efek suara, supaya telinga mengingat kalimatnya.
      const jawaban = soal.answer ?? [];
      const gabung = jawaban.join(jawaban.join('').length > 0 && hasCommonHanzi(jawaban.join('')) ? '' : ' ');
      if (bisaDiucapkan(gabung, inggris)) ctx.tunda(550, () => s.speech.speakAuto(gabung));
    },
    destroy() {},
  };
};
