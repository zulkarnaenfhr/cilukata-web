// Satu unit di peta: spanduk (dengan tombol Panduan) dan daftar kartu pelajarannya.
import { KartuPelajaran, KartuUjian, SpandukUnit } from '@base/components/molecules';
import type { Lesson } from '@base/entity/course.model';
import { pesan } from '@base/helper/message/id.message';
import type { LessonStatus } from '@service/progress-store.service';
import type { JenisStiker } from '@service/stiker.service';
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

/** Potongan jalan dari batu sebuah pelajaran ke batu berikutnya (batu berselang-seling kiri dan kanan). */
function Jalur({ ke, lewat }: { ke: 'kiri' | 'kanan'; lewat: boolean }) {
  const [dari, sampai] = ke === 'kanan' ? [22, 78] : [78, 22];
  return (
    <svg className={`jalur${lewat ? ' jalur--lewat' : ''}`} viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true" focusable="false">
      <path d={`M${dari} 50 C${dari} 100 ${sampai} 100 ${sampai} 150`} />
    </svg>
  );
}

/** Unit lengkap dengan kartu pelajarannya. */
export function DaftarUnit({ nama, zh, judul, warna, selesai, butir, pelajarBaru, onPilih, onPanduan, ujian }: PropsDaftarUnit) {
  return (
    <section className="unit" aria-label={pesan('peta.unit.aria', { judul: nama, sub: judul })}>
      <SpandukUnit nama={nama} zh={zh} judul={judul} warna={warna} selesai={selesai} total={butir.length} onPanduan={onPanduan} />
      <ul className="pelajaran">
        {butir.map((b, i) => (
          <li key={b.lesson.id} className="pelajaran__simpul">
            {i < butir.length - 1 ? <Jalur ke={i % 2 === 0 ? 'kanan' : 'kiri'} lewat={b.status === 'selesai'} /> : null}
            <KartuPelajaran lesson={b.lesson} status={b.status} kata={b.kata} stiker={b.stiker} pelajarBaru={pelajarBaru} onPilih={() => onPilih(b.lesson)} />
          </li>
        ))}
        {ujian ? <li className="pelajaran__ujian"><KartuUjian {...ujian} /></li> : null}
      </ul>
    </section>
  );
}
