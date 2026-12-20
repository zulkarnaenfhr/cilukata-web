// Percakapan bergaya chat: baris muncul satu per satu, tiap baris bisa diketuk untuk didengar, pinyin dan arti
// bisa disembunyikan. Tidak dinilai; Lanjut aktif setelah semua baris terbuka. Padanan `DialogExerciseView` iOS.
import { languageInfo } from '@base/entity/app-language.model';
import type { DialogLine } from '@base/entity/course.model';
import { warnaAvatar } from '@base/helper/constants/tema.constants';
import { el, tambah } from '@base/helper/util/dom.util';
import { ikon } from '@base/components/ikon.component';
import { lencana, tombol } from '@base/components/komponen.component';
import type { PembuatTampilan } from './soal.model';
import { petunjuk } from './soal-umum.component';

/** Membuat tampilan soal percakapan. */
export const percakapanSoal: PembuatTampilan = (soal, ctx) => {
  const s = ctx.session;
  const baris: readonly DialogLine[] = soal.lines ?? [];
  const saya = s.speaker;
  let terbuka = Math.min(1, baris.length);
  let tampilPinyin = s.showPinyin;
  let tampilArti = true;

  /** Tokoh utama selalu di kanan; pembicara pertama di kiri bila tokoh utama tidak ikut bicara. */
  const dikanan = (l: DialogLine): boolean => {
    if (l.speaker === saya) return true;
    if (baris.some((x) => x.speaker === saya)) return false;
    return l.speaker !== baris[0]?.speaker;
  };

  const daftar = el('ul', { kelas: 'dialog__daftar', 'aria-live': 'polite', 'aria-label': 'Percakapan' });
  const tempatTombol = el('div');
  const alat = el('div', { kelas: 'dialog__alat' });
  const akar = el('div', { kelas: 'soal' }, lencana('Percakapan', 'pilihan', 'percakapan'), petunjuk(soal.title ?? 'Percakapan'), alat, daftar, tempatTombol);

  /** Tombol sakelar untuk pinyin dan arti. */
  const sakelar = (nama: string, nilai: () => boolean, ubah: () => void): HTMLButtonElement => {
    const b = el('button', { type: 'button', kelas: 'alih', 'aria-pressed': String(nilai()) }, ikon(nilai() ? 'mata' : 'mataMati', 18), nama);
    b.addEventListener('click', () => {
      ubah();
      b.setAttribute('aria-pressed', String(nilai()));
      b.replaceChildren(ikon(nilai() ? 'mata' : 'mataMati', 18), nama);
      gambarBaris();
    });
    return b;
  };

  /** Satu gelembung percakapan; mengetuknya membacakan barisnya. */
  const gelembung = (l: DialogLine): HTMLElement => {
    const kanan = dikanan(l);
    const warna = warnaAvatar(l.speaker, saya);
    const isi = el('button', { type: 'button', kelas: `gelembung${kanan ? ' gelembung--kanan' : ''}`, 'aria-label': `${l.speaker}: ${l.hz}. Ketuk untuk mendengar.` },
      el('span', { kelas: 'gelembung__nama' }, l.speaker),
      el('span', { kelas: 'gelembung__hz hanzi' }, l.hz),
      tampilPinyin && l.py ? el('span', { kelas: 'gelembung__py' }, l.py) : null,
      tampilArti && l.id ? el('span', { kelas: 'gelembung__id' }, l.id) : null);
    isi.addEventListener('click', () => s.speech.speak(l.hz));
    const avatar = el('span', { kelas: 'avatar', 'aria-hidden': 'true' }, [...l.speaker][0] ?? '');
    return el('li', { kelas: `gelembung-baris${kanan ? ' gelembung-baris--kanan' : ''}`, style: `--warna-avatar:${warna}` }, avatar, isi);
  };

  /** Menandai bahwa semua baris sudah dibuka: Lanjut aktif. */
  const lapor = (): void => { if (terbuka >= baris.length) ctx.ubahDraf({ siap: true, benar: true, jawabanBenar: '' }); };

  /** Menggambar baris yang sudah terbuka dan tombol "Baris berikutnya". */
  function gambarBaris(): void {
    daftar.replaceChildren(...baris.slice(0, terbuka).map(gelembung));
    tempatTombol.replaceChildren();
    if (terbuka < baris.length) {
      const berikut = tombol(`Baris berikutnya (${terbuka}/${baris.length})`, {
        gaya: 'kedua', ikon: 'percakapan',
        onKlik: () => {
          terbuka += 1;
          s.speech.speak(baris[terbuka - 1]!.hz);
          gambarBaris();
          lapor();
          const baru = daftar.lastElementChild;
          if (baru && typeof baru.scrollIntoView === 'function') baru.scrollIntoView({ block: 'nearest' });
        },
      });
      tambah(tempatTombol, berikut);
    }
  }

  if (baris.some((l) => l.py)) alat.appendChild(sakelar(languageInfo(s.language).readingLabel, () => tampilPinyin, () => { tampilPinyin = !tampilPinyin; }));
  alat.appendChild(sakelar('Arti', () => tampilArti, () => { tampilArti = !tampilArti; }));
  alat.appendChild(el('span', { kelas: 'spasi' }));
  const putar = el('button', { type: 'button', kelas: 'putar-semua' }, ikon('main', 16), 'Putar semua');
  putar.addEventListener('click', () => {
    terbuka = baris.length;
    s.speech.speakSequence(baris.map((l) => l.hz));
    gambarBaris();
    lapor();
  });
  alat.appendChild(putar);

  gambarBaris();
  lapor();
  // Baris pertama langsung dibacakan sebentar setelah soal muncul.
  if (baris[0]) ctx.tunda(400, () => s.speech.speakAuto(baris[0]!.hz));

  return { el: akar, periksa() {}, destroy() {} };
};
