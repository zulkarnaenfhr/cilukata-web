// Layar Peta belajar: kartu tiap Bagian, spanduk unit yang menempel di atas saat digulir, kartu pelajaran,
// dan satu tombol "Main" di bawah. Di layar lebar (>= 900 px) daftar di kiri dan panel mulai di kanan,
// di layar sempit panel menjadi lembar bawah. Padanan `HomeView` di iOS (tanpa tes penempatan, ujian, buku
// kesalahan, dan ulangan kosakata: itu fitur fase 2).
import { ALL_LANGUAGES, languageInfo, type AppLanguage } from '../models/app-language';
import type { Course, CourseSection, CourseUnit, Lesson } from '../models/course';
import type { LessonStatus } from '../services/progress-store';
import { warnaUnit } from '../styles/tema';
import { el, isi } from '../ui/dom';
import { tanya } from '../ui/dialog';
import { ikon, ikonDariMateri } from '../ui/ikon';
import { lencana, tombol, batangKemajuan, type GayaLencana } from '../ui/komponen';
import { panda } from '../ui/panda';
import { adaHanzi } from '../ui/teks';
import type { Layar, Router } from '../app/router';
import type { Session } from '../app/session';
import { kataIntip } from './bantu-unit';
import { panelMulai, pesanLompat } from './mulai-pelajaran';
import { statistik } from './statistik';

/** Tulisan dan ikon tiap status pelajaran (sama dengan `LessonStatus` di iOS). */
const STATUS: Record<LessonStatus, { label: string; ikon: string; gaya: GayaLencana }> = {
  selesai: { label: 'Selesai', ikon: 'periksa', gaya: 'benar' },
  sekarang: { label: 'Sekarang', ikon: 'main', gaya: 'hadiah' },
  terbuka: { label: 'Terbuka', ikon: 'kunciTerbuka', gaya: 'pilihan' },
  dilewati: { label: 'Dilewati', ikon: 'lompat', gaya: 'nonaktif' },
  terkunci: { label: 'Terkunci', ikon: 'kunci', gaya: 'nonaktif' },
};

/** Pelajaran yang sedang dipilih beserta unit dan warnanya. */
interface Pilihan {
  lesson: Lesson;
  unit: CourseUnit;
  warna: string;
}

/** Peringatan bila perangkat tidak punya suara bahasa yang dipelajari. */
function teksPeringatanSuara(bahasa: AppLanguage): string {
  const nama = bahasa === 'english' ? 'Inggris' : 'Mandarin';
  return `Perangkat ini belum punya suara bahasa ${nama}, jadi soal dengar diganti soal baca. ` +
    `Pasang suara ${nama} di pengaturan perangkat kalau mau mendengar.`;
}

/** Membuat layar peta. Materi dimuat dulu; galat dimuat ditangani router. */
export async function petaLayar(session: Session, router: Router): Promise<Layar> {
  const course = await session.course();
  const progress = session.progress;
  let dipilih: Pilihan | null = null;
  let hidup = true;
  let kartuAsal: HTMLElement | null = null;

  const akar = el('main', { kelas: 'peta' });
  const kolom = el('div', { kelas: 'peta__kolom' });
  const statistikSlot = el('div');
  const peringatanSlot = el('div');
  const gulir = el('div', { kelas: 'peta__gulir' });
  const barSlot = el('div');
  const detail = el('aside', { kelas: 'peta__detail', 'aria-label': 'Ringkasan pelajaran' });
  const latar = el('button', { type: 'button', kelas: 'latar-lembar', 'aria-label': 'Tutup ringkasan pelajaran', tabindex: -1 });
  const h1 = el('h1', { kelas: 'sr-saja', tabindex: -1 }, 'Peta belajar');
  kolom.append(h1, statistikSlot, peringatanSlot, gulir, barSlot);
  akar.append(kolom, latar, detail);

  // ---------- potongan layar ----------

  /** Kartu pelajaran menurut id (id tidak dimasukkan ke selector supaya karakter aneh aman). */
  const cariKartu = (id: string): HTMLElement | null =>
    [...gulir.querySelectorAll<HTMLElement>('[data-pelajaran]')].find((k) => k.dataset.pelajaran === id) ?? null;

  /** Menggulir ke sebuah pelajaran (bila browser mendukung). */
  const keKartu = (lesson: Lesson, halus = true): void => {
    const kartu = cariKartu(lesson.id);
    if (kartu && typeof kartu.scrollIntoView === 'function') kartu.scrollIntoView({ block: 'center', behavior: halus ? 'smooth' : 'auto' });
  };

  /** Pelajar melompat ke sebuah pelajaran: tanya dulu, lalu tandai yang sebelumnya dilewati. Mengembalikan true bila jadi. */
  const lompat = async (lesson: Lesson): Promise<boolean> => {
    const dilewati = progress.lessonsToSkip(lesson).length;
    const setuju = await tanya(akar, { judul: 'Lompat ke sini?', pesan: pesanLompat(lesson, dilewati), ya: 'Ya, lompat', batal: 'Batal' });
    if (!setuju || !hidup) return false;
    progress.jump(lesson);
    return true;
  };

  /** Membuka layar pelajaran. */
  const main = (lesson: Lesson): void => router.go(`/pelajaran/${encodeURIComponent(lesson.id)}`);

  /** Menutup panel mulai dan mengembalikan fokus ke kartu asal. */
  const tutupPanel = (): void => {
    dipilih = null;
    akar.classList.remove('peta--lembar');
    gambarPanel();
    kartuAsal?.focus({ preventScroll: true });
  };

  /** Menggambar panel mulai (atau keterangan kosong di layar lebar). */
  function gambarPanel(): void {
    detail.removeAttribute('role');
    detail.removeAttribute('aria-modal');
    if (!dipilih) {
      isi(detail, el('p', { kelas: 'mulai__kosong' }, 'Pilih pelajaran di sebelah kiri.'));
      return;
    }
    const { lesson, unit, warna } = dipilih;
    // Di layar sempit panel menutupi peta, jadi pembaca layar diberi tahu bahwa ia kotak dialog.
    if (window.matchMedia?.('(max-width: 899px)').matches ?? true) {
      detail.setAttribute('role', 'dialog');
      detail.setAttribute('aria-modal', 'true');
    }
    const panel = panelMulai({
      progress, lesson, unit, warna, onTutup: tutupPanel, onMulai: () => main(lesson),
      onLompat: () => { void lompat(lesson).then((jadi) => { if (jadi) main(lesson); }); },
    });
    isi(detail, panel);
    panel.querySelector<HTMLElement>('[data-fokus]')?.focus({ preventScroll: true });
  }

  /** Memilih sebuah pelajaran dari kartunya. */
  const pilih = (p: Pilihan, kartu: HTMLElement): void => {
    dipilih = p;
    kartuAsal = kartu;
    akar.classList.add('peta--lembar');
    gambarPanel();
  };

  /** Kartu satu pelajaran. */
  const kartuPelajaran = (lesson: Lesson, unit: CourseUnit, warna: string): HTMLElement => {
    const status = progress.status(lesson);
    const info = STATUS[status];
    const kata = kataIntip(lesson);
    const barusan = progress.isNewLearner;
    const nama = `${lesson.title}, ${info.label.toLowerCase()}` + (status === 'selesai' && kata ? `, kata ${kata}` : '');
    const kanan = el('span', { kelas: 'kartu-pelajaran__kanan' });
    if (kata) {
      const hz = adaHanzi(kata);
      const tutup = status !== 'selesai';
      kanan.appendChild(el('span', { kelas: `kata-intip${hz ? ' kata-intip--hanzi' : ''}${tutup ? ' kata-intip--tutup' : ''}`, 'aria-hidden': 'true' }, kata));
    } else {
      kanan.appendChild(ikon(ikonDariMateri(lesson.icon), 26));
    }
    const k = el('button', {
      type: 'button',
      kelas: `kartu kartu-pelajaran${status === 'sekarang' ? ' kartu--sekarang' : ''}`,
      'data-pelajaran': lesson.id,
      'data-status': status,
      'aria-label': nama,
    },
    // Panda hanya satu di peta: di sapaan untuk pelajar baru, selain itu di kartu "sekarang".
    status === 'sekarang' && !barusan ? panda(54) : null,
    el('span', { kelas: 'kartu-pelajaran__teks' },
      el('span', { kelas: 'kartu-pelajaran__judul' }, lesson.title),
      lencana(info.label, info.gaya, info.ikon)),
    kanan);
    k.addEventListener('click', () => pilih({ lesson, unit, warna }, k));
    return k;
  };

  /** Spanduk satu unit dengan tombol panduan. */
  const spanduk = (unit: CourseUnit, warna: string): HTMLElement => {
    const nama = el('div', { kelas: 'unit__nama' }, el('span', {}, unit.title), unit.zh ? el('span', { kelas: 'hanzi' }, `· ${unit.zh}`) : null);
    const teks = el('div', { kelas: 'unit__teks' }, nama, el('div', { kelas: 'unit__judul' }, unit.subtitle),
      el('div', { kelas: 'unit__jumlah' }, `${progress.completedCount(unit)}/${unit.lessons.length} pelajaran`));
    const kotak = el('div', { kelas: 'unit__kotak', style: `--warna-unit:${warna}` }, teks);
    if (unit.guide && unit.guide.length > 0) {
      const g = el('button', { type: 'button', kelas: 'unit__panduan', 'aria-label': `Buka panduan ${unit.title}` }, ikon('buku', 22), 'Panduan');
      g.addEventListener('click', () => router.go(`/panduan/${encodeURIComponent(unit.id)}`));
      kotak.appendChild(g);
    }
    return el('div', { kelas: 'unit__spanduk' }, kotak);
  };

  /** Kartu pembuka satu bagian (judul, tingkat, kemajuan, tombol mulai dari sini). */
  const kartuBagian = (bagian: CourseSection): HTMLElement => {
    const semua = bagian.units.flatMap((u) => u.lessons);
    const selesai = semua.filter((l) => progress.isCompleted(l)).length;
    const pertama = semua[0];
    const terkunci = pertama ? !progress.isUnlocked(pertama) : false;
    const bar = batangKemajuan(semua.length === 0 ? 0 : selesai / semua.length, 'aksi');
    bar.el.setAttribute('aria-label', `Kemajuan ${bagian.title}`);
    const k = el('section', { kelas: 'bagian', 'aria-label': bagian.title },
      el('div', { kelas: 'bagian__atas' }, el('h2', { kelas: 'bagian__judul' }, bagian.title), bagian.level ? el('span', { kelas: 'bagian__tingkat' }, bagian.level) : null),
      el('p', { kelas: 'bagian__sub' }, bagian.subtitle),
      el('div', { kelas: 'bagian__kemajuan' }, bar.el, `${selesai}/${semua.length}`));
    // Hiasan Hanzi besar hanya untuk kursus Mandarin (judul Inggris terlalu panjang).
    if (bagian.zh && session.language === 'mandarin') k.appendChild(el('span', { kelas: 'bagian__hiasan hanzi', 'aria-hidden': 'true' }, bagian.zh));
    if (terkunci && bagian.level && pertama) {
      const t = tombol('Mulai dari bagian ini', { gaya: 'kedua', ikon: 'lompat' });
      t.addEventListener('click', () => {
        void tanya(akar, {
          judul: `Mulai dari ${bagian.title}?`,
          pesan: `Cocok kalau kamu sudah di tingkat ${bagian.level}. Pelajaran sebelumnya ditandai "dilewati" (tanpa XP) dan tetap bisa dikerjakan kapan saja.`,
          ya: 'Ya, mulai di sini',
        }).then((setuju) => { if (setuju && hidup) { progress.jump(pertama); keKartu(pertama); } });
      });
      k.appendChild(t);
    }
    return k;
  };

  /** Pilihan bahasa belajar. */
  const pilihanBahasa = (): HTMLElement => {
    const grup = el('div', { kelas: 'bahasa', role: 'group', 'aria-label': 'Bahasa yang dipelajari' });
    for (const b of ALL_LANGUAGES) {
      const t = el('button', { type: 'button', 'aria-pressed': String(session.language === b) }, languageInfo(b).name);
      t.addEventListener('click', () => {
        if (session.language === b) return;
        session.setLanguage(b);
        router.go('/peta'); // materi berganti, jadi layar dibuat ulang
      });
      grup.appendChild(t);
    }
    return el('div', { kelas: 'sapaan', style: 'justify-content:space-between' }, el('span', { kelas: 'teks-kedua' }, 'Belajar:'), grup);
  };

  /** Isi gulir: sapaan, tiap bagian dengan unit dan kartu pelajaran. */
  const gambarDaftar = (c: Course): void => {
    const hasil: HTMLElement[] = [pilihanBahasa()];
    if (progress.isNewLearner) {
      hasil.push(el('div', { kelas: 'sapaan' }, panda(76), el('p', { kelas: 'judul' }, 'Ada kata yang ngumpet. Coba intip.')));
    }
    let nomorUnit = 0;
    for (const bagian of c.sections) {
      hasil.push(kartuBagian(bagian));
      for (const unit of bagian.units) {
        const warna = warnaUnit(nomorUnit++);
        const daftar = el('ul', { kelas: 'pelajaran' });
        for (const l of unit.lessons) daftar.appendChild(el('li', {}, kartuPelajaran(l, unit, warna)));
        hasil.push(el('section', { kelas: 'unit', 'aria-label': `${unit.title}: ${unit.subtitle}` }, spanduk(unit, warna), daftar));
      }
    }
    if (progress.currentLesson()) hasil.push(el('p', { kelas: 'peta__penutup' }, 'Selesaikan semua unit untuk menamatkan buku modul.'));
    isi(gulir, ...hasil);
  };

  /** Bilah bawah: "Main" untuk pelajaran sekarang, atau kartu penutup bila semuanya sudah dilewati. */
  const gambarBar = (): void => {
    const sekarang = progress.currentLesson();
    if (!sekarang) {
      isi(barSlot, el('div', { kelas: 'main-bar' }, el('div', { kelas: 'kartu main-bar__selesai' }, panda(52, 'senang'), 'Semua kata sudah ketahuan. Mau ulangi yang mana?')));
      return;
    }
    const m = el('button', { type: 'button', kelas: 'btn btn--utama main-bar__main', 'aria-label': `Main, ${sekarang.title}` },
      el('span', {}, 'Main'), el('small', {}, sekarang.title));
    m.addEventListener('click', () => main(sekarang));
    const lokasi = tombol(ikon('lokasi', 22), { gaya: 'kedua', label: 'Ke pelajaran saat ini', onKlik: () => keKartu(sekarang) });
    lokasi.classList.add('main-bar__lokasi');
    isi(barSlot, el('div', { kelas: 'main-bar' }, el('div', { kelas: 'main-bar__baris' }, m, lokasi)));
  };

  /** Peringatan tidak ada suara untuk bahasa ini. */
  const gambarPeringatan = (): void => {
    isi(peringatanSlot, session.voiceMissing ? el('p', { kelas: 'peringatan', role: 'status' }, teksPeringatanSuara(session.language)) : null);
  };

  /** Menggambar ulang yang berubah saat kemajuan berubah (mis. sesudah melompat), tanpa menggeser gulir. */
  const segarkan = (): void => {
    const atas = gulir.scrollTop;
    isi(statistikSlot, statistik(progress));
    gambarDaftar(course);
    gambarBar();
    gulir.scrollTop = atas;
    if (dipilih) {
      // Kartu baru dibuat ulang: pulihkan penunjuk kartu asal dan panel.
      kartuAsal = cariKartu(dipilih.lesson.id);
      gambarPanel();
    }
  };

  // ---------- pasang ----------
  segarkan();
  gambarPanel();
  gambarPeringatan();
  // Daftar suara baru siap beberapa saat setelah halaman dibuka; peringatan diperbarui setelah itu.
  void session.speech.ready().then(() => { if (hidup) gambarPeringatan(); });
  const berhenti = progress.subscribe(() => { if (hidup) segarkan(); });
  const tekanTombol = (e: KeyboardEvent): void => { if (e.key === 'Escape' && dipilih) tutupPanel(); };
  akar.addEventListener('keydown', tekanTombol);
  latar.addEventListener('click', tutupPanel);
  // Peta dibuka di pelajaran sekarang; untuk pelajar baru tetap di atas supaya sapaan terlihat.
  const sekarang = progress.currentLesson();

  return {
    judul: 'Peta belajar',
    el: akar,
    dipasang: () => { if (sekarang && !progress.isNewLearner) keKartu(sekarang, false); },
    destroy: () => { hidup = false; berhenti(); },
  };
}
