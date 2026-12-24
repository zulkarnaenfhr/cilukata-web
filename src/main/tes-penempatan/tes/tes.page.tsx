// Halaman Tes penempatan: keterangan, soal per bagian, lalu saran tempat mulai. Keluar di tengah tidak mengubah apa pun.
// Padanan `PlacementView` di iOS.
import { PenandaMemuat, Tombol } from '@base/components/atoms';
import { LayarPesan } from '@base/components/molecules';
import { TataLetakSatuKolom } from '@base/components/templates';
import type { Course, CourseSection, Exercise } from '@base/entity/course.model';
import { pesan } from '@base/helper/message/id.message';
import { label } from '@base/helper/message/label.message';
import { useHalaman, usePemuat, useRouter, useSession } from '@base/hooks';
import {
  BAGIAN_PERTAMA, bagianBerikut, bagianSaran, lulusBagian, mulaiDiBagian, pilihSoalTes, tesTersedia,
} from '@service/placement.service';
import { useState } from 'react';
import { SesiSoal } from '../../belajar/pelajaran/sesi-soal.component';
import './tes.page.css';

/** Halaman tes penempatan. */
export function TesPenempatanPage() {
  const session = useSession();
  const course = usePemuat(async () => {
    const materi = await session.course();
    await session.speech.ready();
    return materi;
  }, [session]);
  return course ? <AlurTes course={course} /> : <PenandaMemuat />;
}

/** Soal untuk satu bagian. */
interface Percobaan {
  index: number;
  questions: Exercise[];
  reserve: Exercise[];
}

/** Keterangan, soal per bagian, atau saran. */
function AlurTes({ course }: { course: Course }) {
  const session = useSession();
  const router = useRouter();
  const [percobaan, setPercobaan] = useState<Percobaan | null>(null);
  /** Indeks bagian yang disarankan; terisi berarti tes selesai. */
  const [saran, setSaran] = useState<number | null>(null);
  const tutup = (): void => router.go('/peta');

  /** Menyiapkan soal satu bagian. Bagian tanpa soal langsung jadi saran. */
  const mulai = (index: number): void => {
    const pilihan = pilihSoalTes(course.sections[index]!, session.listeningOff, (d) => session.shuffle(d));
    if (pilihan.questions.length === 0) setSaran(index);
    else setPercobaan({ index, ...pilihan });
  };

  if (saran !== null) return <Saran bagian={course.sections[saran]!} onTutup={tutup} />;
  if (percobaan) {
    return (
      <SesiSoal
        key={percobaan.index} kind="placement" soal={percobaan.questions} cadangan={percobaan.reserve} judul={pesan('tes.judul')} onTutup={tutup}
        onSelesai={(run) => {
          const lulus = lulusBagian(run);
          const berikut = bagianBerikut(percobaan.index, lulus, course.sections.length);
          if (berikut !== null) mulai(berikut);
          else setSaran(bagianSaran(percobaan.index, lulus));
        }}
      />
    );
  }
  return <Keterangan tersedia={tesTersedia(course)} onMulai={() => mulai(BAGIAN_PERTAMA)} onNanti={tutup} />;
}

/** Keterangan sebelum mulai. */
function Keterangan({ tersedia, onMulai, onNanti }: { tersedia: boolean; onMulai: () => void; onNanti: () => void }) {
  const akar = useHalaman<HTMLElement>(pesan('tes.judul'));
  return (
    <TataLetakSatuKolom akarRef={akar} kelas="tes">
      <LayarPesan tempat="kelas" tokoh="kura" judul={pesan('tes.judul')} isi={pesan('tes.ket')}>
        {tersedia ? <Tombol onKlik={onMulai}>{pesan('tes.mulai')}</Tombol> : null}
        <Tombol gaya="kedua" onKlik={onNanti}>{pesan('tes.nanti')}</Tombol>
      </LayarPesan>
    </TataLetakSatuKolom>
  );
}

/** Saran tempat mulai: pelajar yang memilih. */
function Saran({ bagian, onTutup }: { bagian: CourseSection; onTutup: () => void }) {
  const session = useSession();
  const judul = pesan('tes.saran', { bagian: label(bagian.title) });
  const akar = useHalaman<HTMLElement>(judul);

  /** Menutup ajakan di peta, lalu (bila dipilih) melewati pelajaran sebelum bagian itu. */
  const selesai = (mulaiDiSini: boolean): void => {
    if (mulaiDiSini) mulaiDiBagian(bagian, session.progress);
    session.progress.dismissPlacement();
    onTutup();
  };

  return (
    <TataLetakSatuKolom akarRef={akar} kelas="tes">
      <LayarPesan tempat="kelas" tokoh="kura" judul={judul} isi={label(bagian.subtitle)}>
        <Tombol onKlik={() => selesai(true)}>{pesan('tes.mulaiDiSini')}</Tombol>
        <Tombol gaya="kedua" onKlik={() => selesai(false)}>{pesan('tes.tetap')}</Tombol>
      </LayarPesan>
    </TataLetakSatuKolom>
  );
}
