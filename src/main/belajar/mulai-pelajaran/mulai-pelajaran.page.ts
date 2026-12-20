// Panel "Mulai" sebuah pelajaran: lembar bawah di layar sempit, kolom kanan di layar lebar.
// Memuat ringkasan pelajaran, tombol mulai, dan (bila terkunci) tawaran lompat. Padanan `LessonStartSheet` iOS.
import { isGraded, type CourseUnit, type Lesson } from '@base/entity/course.model';
import type { ProgressStore } from '@service/progress-store.service';
import { el } from '@base/helper/util/dom.util';
import { ikon, ikonDariMateri } from '@base/components/ikon.component';
import { lencana, tombol } from '@base/components/komponen.component';

/** Bahan membuat panel. */
export interface BahanPanel {
  progress: ProgressStore;
  lesson: Lesson;
  unit: CourseUnit;
  /** Warna unit (kode heksa dari tema). */
  warna: string;
  /** Pelajar menekan Mulai (pelajaran sudah terbuka). */
  onMulai: () => void;
  /** Pelajar menekan Lompat ke sini (pemanggil yang menanyakan konfirmasi). */
  onLompat: () => void;
  /** Panel ditutup (hanya terlihat di layar sempit). */
  onTutup: () => void;
}

/** Teks konfirmasi melompat, sama dengan iOS. */
export function pesanLompat(lesson: Pick<Lesson, 'title'>, jumlahDilewati: number): string {
  return `Kamu akan melewati ${jumlahDilewati} pelajaran dan langsung mulai "${lesson.title}". ` +
    'Yang dilewati tidak memberi XP, tetapi tetap bisa dikerjakan kapan saja.';
}

/** Membuat panel mulai pelajaran. */
export function panelMulai(b: BahanPanel): HTMLElement {
  const { progress, lesson, unit } = b;
  const terbuka = progress.isUnlocked(lesson);
  const selesai = progress.isCompleted(lesson);
  const dilewati = terbuka ? 0 : progress.lessonsToSkip(lesson).length;
  const jumlahSoal = lesson.exercises.filter(isGraded).length;

  const lencanaBaris = el('div', { kelas: 'mulai__lencana' },
    lencana(`${jumlahSoal} soal`, 'pilihan', 'daftar'),
    lencana(selesai ? '+5 XP' : '+10 XP', 'hadiah', 'petir'),
    selesai ? lencana(`${progress.timesCompleted(lesson)}×`, 'benar', 'periksa') : null);

  const isi = el('div', { kelas: 'mulai__isi' }, el('p', { kelas: 'teks-kedua' }, lesson.subtitle), lencanaBaris);
  if (terbuka) {
    isi.appendChild(tombol(selesai ? 'Ulangi pelajaran' : 'Mulai', { onKlik: b.onMulai }));
  } else {
    isi.appendChild(el('p', { kelas: 'mulai__kunci' }, ikon('kunci', 16), `Terkunci · ${dilewati} pelajaran sebelumnya belum selesai`));
    isi.appendChild(tombol('Lompat ke sini', { gaya: 'kedua', ikon: 'lompat', onKlik: b.onLompat }));
  }

  const judul = el('h2', { kelas: 'judul', tabindex: -1, 'data-fokus': true }, lesson.title);
  const tutup = el('button', { type: 'button', kelas: 'mulai__tutup', 'aria-label': 'Tutup' }, ikon('silang', 20));
  tutup.addEventListener('click', b.onTutup);
  const kepala = el('div', { kelas: 'mulai__kepala', style: `--warna-unit:${b.warna}` },
    el('span', { kelas: 'mulai__ikon' }, ikon(ikonDariMateri(lesson.icon), 24)),
    el('div', { kelas: 'mulai__nama' }, el('div', { kelas: 'mulai__unit' }, `${unit.title} · ${unit.subtitle}`), judul),
    tutup);
  return el('section', { kelas: 'mulai', 'aria-label': `Mulai pelajaran ${lesson.title}` }, kepala, isi);
}
