// Layar pelajaran: menampilkan soal satu per satu, tombol Periksa/Lanjut, umpan balik, lalu hasil.
// Aturan jalannya sesi (ulang soal salah, XP, simpan) ada di `LessonRun`; layar ini hanya menampilkan dan meneruskan.
// Padanan `LessonView` di iOS.
import type { Layar, Router } from '@app/router';
import type { Session } from '@service/session.service';
import { isGraded, type Exercise } from '@base/entity/course.model';
import { LessonRun } from '@service/lesson-run.service';
import { tanya } from '@base/components/dialog.component';
import { el, isi } from '@base/helper/util/dom.util';
import { ikon } from '@base/components/ikon.component';
import { batangKemajuan, tombol } from '@base/components/komponen.component';
import { cariPelajaran } from '@base/helper/util/unit.util';
import { teksPeringatanSuara } from '@base/helper/message/peringatan-suara.message';
import { layarHasil } from '@main/belajar/hasil/hasil.page';
import { buatTampilanSoal } from './soal/soal-view.component';
import { DRAF_KOSONG, type Draf, type KonteksSoal, type TampilanSoal } from './soal/soal.model';
import { panelUmpan } from './umpan-balik.component';

/** Layar sederhana dengan satu pesan dan tombol kembali ke peta. */
function layarPesan(router: Router, judul: string, pesan: string): Layar {
  return {
    judul,
    el: el('main', { kelas: 'layar layar--tengah' }, el('h1', { tabindex: -1 }, judul), el('p', {}, pesan),
      tombol('Ke peta belajar', { onKlik: () => router.go('/peta') })),
  };
}

/** Membuat layar pelajaran untuk `lessonId`. */
export async function pelajaranLayar(session: Session, router: Router, lessonId: string): Promise<Layar> {
  const course = await session.course();
  const temu = cariPelajaran(course, lessonId);
  if (!temu) return layarPesan(router, 'Pelajaran tidak ketemu', 'Pelajaran ini tidak ada di mode yang sedang dipakai.');
  const { lesson } = temu;
  const progress = session.progress;
  if (!progress.isUnlocked(lesson)) return layarPesan(router, 'Pelajaran masih terkunci', 'Selesaikan pelajaran sebelumnya dulu, atau lompat dari peta belajar.');
  // Daftar suara perlu siap sebelum tahu soal dengar bisa dikerjakan atau harus diganti soal baca.
  await session.speech.ready();

  let hidup = true;
  const pewaktu = new Set<number>();
  const mulaiMs = session.now();
  const run = new LessonRun(lesson.exercises, progress.isCompleted(lesson), session.listeningOff, session.speakingOff);

  const akar = el('main', { kelas: 'layar pelajaran-layar' });
  const batang = batangKemajuan(0);
  const tutup = el('button', { type: 'button', kelas: 'pel__tutup', 'aria-label': 'Tutup pelajaran' }, ikon('silang', 20));
  const atas = el('div', { kelas: 'pel__atas' }, tutup, batang.el);
  const isiSoal = el('div', { kelas: 'pel__isi' });
  const bawah = el('div', { kelas: 'pel__bawah' });
  const h1 = el('h1', { kelas: 'sr-saja' }, `Pelajaran: ${lesson.title}`);
  const tempatToast = el('div', { role: 'status' });
  akar.append(h1, atas, isiSoal, bawah, tempatToast);

  let tampilan: TampilanSoal | null = null;
  let draf: Draf = DRAF_KOSONG;
  let diperiksa = false;
  let tombolUtama: HTMLButtonElement | null = null;

  /** Menjadwalkan kerja yang dibatalkan saat soal berganti atau layar ditutup. */
  const tunda = (ms: number, fn: () => void): void => {
    const id = window.setTimeout(() => { pewaktu.delete(id); if (hidup) fn(); }, ms);
    pewaktu.add(id);
  };
  const bersihkanPewaktu = (): void => { for (const id of pewaktu) window.clearTimeout(id); pewaktu.clear(); };

  const ctx: KonteksSoal = {
    session,
    acak: (d) => session.shuffle(d),
    tunda,
    ubahDraf: (d) => { draf = d; if (tombolUtama) tombolUtama.disabled = !d.siap; },
  };

  /** Pesan singkat yang hilang sendiri. */
  let pewaktuToast = 0;
  const toast = (teks: string): void => {
    isi(tempatToast, el('p', { kelas: 'toast' }, teks));
    // Pewaktu sendiri: pewaktu soal dibatalkan saat soal berganti, padahal pesan ini justru muncul bersama pergantian soal.
    window.clearTimeout(pewaktuToast);
    pewaktuToast = window.setTimeout(() => isi(tempatToast), 3200);
  };

  /** Menutup pelajaran dengan konfirmasi. */
  const keluar = async (): Promise<void> => {
    const ya = await tanya(akar, { judul: 'Keluar dulu?', pesan: 'Pelajaran ini belum tersimpan.', ya: 'Keluar', batal: 'Lanjut main', berbahaya: true });
    if (ya && hidup) { session.speech.stop(); router.go('/peta'); }
  };
  tutup.addEventListener('click', () => { void keluar(); });

  /** Layar hasil; kemajuan disimpan di sini (sekali) supaya tidak hilang bila pelajar menutup peramban. */
  const selesai = (): void => {
    tampilan?.destroy();
    tampilan = null;
    bersihkanPewaktu();
    session.speech.stop();
    if (run.countsForStreak) progress.recordStudy();
    run.save(lesson, progress);
    session.sound.play('complete');
    const detik = (session.now() - mulaiMs) / 1000;
    isi(akar, layarHasil({ xp: run.earnedXP, ketepatan: run.accuracy, detik, sempurna: run.mistakes === 0, onLanjut: () => router.go('/peta') }));
    akar.querySelector<HTMLElement>('h1')?.focus({ preventScroll: true });
  };

  /** Pelajar tidak bisa mendengar atau berbicara: ubah atau lewati soal ini dan sisanya. */
  const lewati = (jenis: 'dengar' | 'bicara'): void => {
    session.speech.stop();
    if (jenis === 'dengar') session.userListeningOff = true; else session.userSpeakingOff = true;
    toast(jenis === 'dengar'
      ? 'Soal mendengar dimatikan sampai halaman ini ditutup. Pilih bahasa lagi untuk menyalakannya.'
      : 'Soal berbicara dimatikan sampai halaman ini ditutup. Pilih bahasa lagi untuk menyalakannya.');
    run.skip(session.listeningOff, session.speakingOff);
    tampilkan();
  };

  /** Tombol kecil "tidak bisa dengar/bicara". */
  const tombolLewati = (teks: string, namaIkon: string, aksi: () => void): HTMLButtonElement => {
    const b = el('button', { type: 'button', kelas: 'lewati' }, ikon(namaIkon, 18), teks);
    b.addEventListener('click', aksi);
    return b;
  };

  /** Memeriksa jawaban dan menampilkan umpan balik. */
  const periksa = (soal: Exercise): void => {
    if (diperiksa) return;
    diperiksa = true;
    const benar = draf.benar;
    const akanUlang = run.willRetry;
    run.answer(benar, progress);
    tampilan?.periksa();
    session.sound.play(benar ? 'correct' : 'wrong');
    const panel = panelUmpan({ benar, akanUlang, jawaban: draf.jawabanBenar, penjelasan: soal.explanation, acak: session.random, onLanjut: lanjut });
    isi(bawah, panel);
    bawah.className = ''; // panel umpan balik mengatur jaraknya sendiri
    panel.querySelector<HTMLElement>('[data-fokus]')?.focus({ preventScroll: true });
  };

  /** Pindah ke soal berikutnya (atau hasil). */
  function lanjut(): void {
    session.speech.stop();
    run.advance();
    tampilkan();
  }

  /** Menampilkan soal sekarang dan tombol bawahnya; bila sesi selesai, menampilkan hasil. */
  function tampilkan(): void {
    tampilan?.destroy();
    tampilan = null;
    bersihkanPewaktu();
    diperiksa = false;
    draf = DRAF_KOSONG;
    const soal = run.current;
    if (!soal) { selesai(); return; }
    batang.ubah(run.progress);
    bawah.className = 'pel__bawah';
    tampilan = buatTampilanSoal(soal, ctx);
    isi(isiSoal, tampilan.el);
    isiSoal.scrollTop = 0;

    const aksi: HTMLElement[] = [];
    if (soal.type === 'listen') aksi.push(tombolLewati('Lagi tidak bisa dengar', 'speakerMati', () => lewati('dengar')));
    else if (soal.type === 'speak') aksi.push(tombolLewati('Lagi tidak bisa bicara', 'mikMati', () => lewati('bicara')));
    // Pasangkan dan kartu tanpa nilai langsung "Lanjut"; soal bernilai lain memakai "Periksa".
    const langsung = soal.type === 'match' || !isGraded(soal);
    tombolUtama = tombol(langsung ? 'Lanjut' : 'Periksa', {
      disabled: !draf.siap,
      onKlik: () => {
        if (!langsung) { periksa(soal); return; }
        session.speech.stop();
        if (soal.type === 'match') { run.answer(true); session.sound.play('correct'); }
        lanjut();
      },
    });
    ctx.ubahDraf(draf);
    isi(bawah, ...aksi, tombolUtama);
    tampilan.el.querySelector<HTMLElement>('[data-fokus]')?.focus({ preventScroll: true });
  }

  tampilkan();
  // Sekali per kunjungan: pelajar diberi tahu mengapa soal dengar berubah menjadi soal baca.
  if (session.voiceMissing && !session.voiceWarningShown) {
    session.voiceWarningShown = true;
    toast(teksPeringatanSuara(session.language, session.speech.supported));
  }

  return {
    judul: lesson.title,
    el: akar,
    destroy: () => { hidup = false; window.clearTimeout(pewaktuToast); bersihkanPewaktu(); tampilan?.destroy(); session.speech.stop(); },
  };
}
