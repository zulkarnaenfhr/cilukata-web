// Halaman Ujian akhir unit: keterangan, soal, lalu hasil (nilai dan pelajaran yang lemah). Padanan `ExamView` iOS.
import { Kartu, PenandaMemuat, Tombol } from '@base/components/atoms';
import { LayarPesan } from '@base/components/molecules';
import { TataLetakSatuKolom } from '@base/components/templates';
import type { CourseUnit, Exercise } from '@base/entity/course.model';
import { pesan } from '@base/helper/message/id.message';
import { label } from '@base/helper/message/label.message';
import { cariUnit } from '@base/helper/util/unit.util';
import { useHalaman, usePemuat, useRouter, useSession } from '@base/hooks';
import { jumlahSoalUjian, lulusUjian, PERSEN_LULUS, pilihSoalUjian, selesaikanUjian, ujianTersedia, type HasilUjian } from '@service/exam.service';
import { useState } from 'react';
import { SesiSoal } from '../../belajar/pelajaran/sesi-soal.component';
import './ujian.page.css';

/** Halaman ujian unit `unitId`. */
export function UjianPage({ unitId }: { unitId: string }) {
  const session = useSession();
  const data = usePemuat(async () => {
    const course = await session.course();
    await session.speech.ready();
    const unit = cariUnit(course, unitId)?.unit;
    return { unit: unit && ujianTersedia(unit, session.progress) ? unit : null };
  }, [session, unitId]);
  if (!data) return <PenandaMemuat />;
  return data.unit ? <AlurUjian unit={data.unit} /> : <BelumTerbuka />;
}

/** Keterangan bahwa ujiannya belum bisa dibuka. */
function BelumTerbuka() {
  const router = useRouter();
  const akar = useHalaman<HTMLElement>(pesan('ujian.tidakAda.judul'));
  return (
    <TataLetakSatuKolom akarRef={akar}>
      <LayarPesan ikon="kunci" tempat="kelas" tokoh="kura" judul={pesan('ujian.tidakAda.judul')} isi={pesan('ujian.tidakAda.isi')}>
        <Tombol onKlik={() => router.go('/peta')}>{pesan('umum.kePeta')}</Tombol>
      </LayarPesan>
    </TataLetakSatuKolom>
  );
}

/** Satu percobaan: nomor, soal, dan cadangan. */
interface Percobaan {
  nomor: number;
  questions: Exercise[];
  reserve: Exercise[];
}

/** Keterangan, percobaan yang berjalan, atau hasil. */
function AlurUjian({ unit }: { unit: CourseUnit }) {
  const session = useSession();
  const router = useRouter();
  const [percobaan, setPercobaan] = useState<Percobaan | null>(null);
  const [hasil, setHasil] = useState<HasilUjian | null>(null);
  const tutup = (): void => router.go('/peta');

  /** Memilih soal acak lalu memulai percobaan baru. */
  const mulai = (): void => {
    const pilihan = pilihSoalUjian(unit, session.listeningOff, (d) => session.shuffle(d));
    if (pilihan.questions.length === 0) return;
    setHasil(null);
    setPercobaan((p) => ({ nomor: (p?.nomor ?? 0) + 1, ...pilihan }));
  };

  if (hasil) return <Hasil hasil={hasil} onSelesai={tutup} onUlangi={mulai} />;
  if (percobaan) {
    return (
      <SesiSoal
        key={percobaan.nomor} kind="exam" soal={percobaan.questions} cadangan={percobaan.reserve} judul={pesan('ujian.judul')} onTutup={tutup}
        onSelesai={(run) => {
          const h = selesaikanUjian(run, unit, session.progress);
          if (h.percent !== null && lulusUjian(h.percent)) session.sound.play('complete');
          setHasil(h);
        }}
      />
    );
  }
  return <Keterangan unit={unit} onMulai={mulai} onNanti={tutup} />;
}

/** Keterangan sebelum mulai. */
function Keterangan({ unit, onMulai, onNanti }: { unit: CourseUnit; onMulai: () => void; onNanti: () => void }) {
  const session = useSession();
  const akar = useHalaman<HTMLElement>(pesan('ujian.judul'));
  const jumlah = jumlahSoalUjian(unit, session.listeningOff);
  return (
    <TataLetakSatuKolom akarRef={akar} kelas="ujian">
      <LayarPesan tempat="kelas" tokoh="kura" judul={pesan('ujian.judul')} isi={jumlah === 0 ? pesan('ujian.kosong') : pesan('ujian.ket', { n: jumlah, persen: PERSEN_LULUS })}>
        <p className="ujian__unit">{`${label(unit.title)} · ${label(unit.subtitle)}`}</p>
        {jumlah > 0 ? <Tombol onKlik={onMulai}>{pesan('ujian.mulai')}</Tombol> : null}
        <Tombol gaya="kedua" onKlik={onNanti}>{pesan('ujian.nanti')}</Tombol>
      </LayarPesan>
    </TataLetakSatuKolom>
  );
}

/** Nilai dan pelajaran yang lemah. */
function Hasil({ hasil, onSelesai, onUlangi }: { hasil: HasilUjian; onSelesai: () => void; onUlangi: () => void }) {
  const { percent, weak } = hasil;
  const lulus = percent !== null && lulusUjian(percent);
  const judul = percent === null ? pesan('ujian.takDijawab.judul') : pesan(lulus ? 'ujian.lulus' : 'ujian.gagal');
  const akar = useHalaman<HTMLElement>(judul);
  return (
    <TataLetakSatuKolom akarRef={akar} kelas="ujian">
      <LayarPesan tempat="kelas" tokoh="kura" judul={judul} isi={percent === null ? pesan('ujian.takDijawab') : undefined}>
        {percent !== null ? <p className="ujian__nilai">{percent}%</p> : null}
        {weak.length > 0 ? (
          <Kartu kelas="ujian__lemah">
            <h2>{pesan('ujian.lemah')}</h2>
            <ul>{weak.map((w) => <li key={w.title}>{pesan('ujian.lemah.butir', { judul: label(w.title), n: w.count })}</li>)}</ul>
          </Kartu>
        ) : null}
        <Tombol onKlik={onSelesai}>{pesan('ujian.selesai')}</Tombol>
        <Tombol gaya="kedua" onKlik={onUlangi}>{pesan('ujian.ulangi')}</Tombol>
      </LayarPesan>
    </TataLetakSatuKolom>
  );
}
