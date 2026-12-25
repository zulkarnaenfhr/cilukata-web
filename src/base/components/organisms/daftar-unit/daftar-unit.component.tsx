// Satu unit di peta: spanduk (dengan tombol Panduan) dan daftar kartu pelajarannya.
import { KartuPelajaran, KartuUjian, SpandukUnit } from '@base/components/molecules';
import type { Lesson } from '@base/entity/course.model';
import { pesan } from '@base/helper/message/id.message';
import type { LessonStatus } from '@service/progress-store.service';
import type { JenisStiker } from '@service/stiker.service';
import type { ReactNode } from 'react';
import './daftar-unit.component.css';

/** Satu baris pelajaran siap tampil. */
export interface ButirPelajaran {
  lesson: Lesson;
  status: LessonStatus;
  /** Kata intipan, atau null. */
  kata: string | null;
  /** Stiker yang sudah didapat. */
  stiker?: JenisStiker;
}

/** Pilihan daftar unit. */
export interface PropsDaftarUnit {
  nama: string;
  zh?: string;
  judul: string;
  /** Tautan kembali ke tingkatnya. */
  kembali?: ReactNode;
  selesai: number;
  butir: readonly ButirPelajaran[];
  onPilih: (lesson: Lesson) => void;
  /** Ada bila ujian akhir unit sudah terbuka. */
  ujian?: { nilai: string; lulus: boolean; onBuka: () => void };
  /** Ada bila unit punya panduan. */
  onPanduan?: () => void;
}

/** Unit lengkap dengan kartu pelajarannya. */
export function DaftarUnit({ nama, zh, judul, kembali, selesai, butir, onPilih, onPanduan, ujian }: PropsDaftarUnit) {
  return (
    <section className="unit" aria-label={pesan('peta.unit.aria', { judul: nama, sub: judul })}>
      <SpandukUnit nama={nama} zh={zh} judul={judul} kembali={kembali} selesai={selesai} total={butir.length} onPanduan={onPanduan} />
      <ul className="pelajaran">
        {butir.map((b) => (
          <li key={b.lesson.id} className="pelajaran__simpul">
            <KartuPelajaran lesson={b.lesson} status={b.status} kata={b.kata} stiker={b.stiker} onPilih={() => onPilih(b.lesson)} />
          </li>
        ))}
        {ujian ? <li className="pelajaran__ujian"><KartuUjian {...ujian} /></li> : null}
      </ul>
    </section>
  );
}
