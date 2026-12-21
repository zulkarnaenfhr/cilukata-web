// Satu unit di peta: spanduk (dengan tombol Panduan) dan daftar kartu pelajarannya.
import { KartuPelajaran, KartuUjian, SpandukUnit } from '@base/components/molecules';
import type { Lesson } from '@base/entity/course.model';
import { pesan } from '@base/helper/message/id.message';
import type { LessonStatus } from '@service/progress-store.service';
import './daftar-unit.component.css';

/** Satu baris pelajaran siap tampil. */
export interface ButirPelajaran {
  lesson: Lesson;
  status: LessonStatus;
  /** Kata intipan, atau null. */
  kata: string | null;
}

/** Pilihan daftar unit. */
export interface PropsDaftarUnit {
  nama: string;
  zh?: string;
  judul: string;
  warna: string;
  selesai: number;
  butir: readonly ButirPelajaran[];
  pelajarBaru: boolean;
  onPilih: (lesson: Lesson) => void;
  /** Ada bila ujian akhir unit sudah terbuka. */
  ujian?: { nilai: string; lulus: boolean; onBuka: () => void };
  /** Ada bila unit punya panduan. */
  onPanduan?: () => void;
}

/** Unit lengkap dengan kartu pelajarannya. */
export function DaftarUnit({ nama, zh, judul, warna, selesai, butir, pelajarBaru, onPilih, onPanduan, ujian }: PropsDaftarUnit) {
  return (
    <section className="unit" aria-label={pesan('peta.unit.aria', { judul: nama, sub: judul })}>
      <SpandukUnit nama={nama} zh={zh} judul={judul} warna={warna} selesai={selesai} total={butir.length} onPanduan={onPanduan} />
      <ul className="pelajaran">
        {butir.map((b) => (
          <li key={b.lesson.id}>
            <KartuPelajaran lesson={b.lesson} status={b.status} kata={b.kata} pelajarBaru={pelajarBaru} onPilih={() => onPilih(b.lesson)} />
          </li>
        ))}
        {ujian ? <li><KartuUjian {...ujian} /></li> : null}
      </ul>
    </section>
  );
}
