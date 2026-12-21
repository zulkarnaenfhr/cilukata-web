// Kartu "Ujian akhir unit" di bawah pelajaran terakhir sebuah unit, dengan nilai terbaik. Padanan `ExamCard` iOS.
import { Ikon, Kartu, Lencana } from '@base/components/atoms';
import { pesan } from '@base/helper/message/id.message';
import './kartu-ujian.component.css';

/** Pilihan kartu ujian. */
export interface PropsKartuUjian {
  /** Teks nilai terbaik: "Belum dicoba", "Lulus 90%", atau "Belum lulus 60%". */
  nilai: string;
  lulus: boolean;
  onBuka: () => void;
}

/** Kartu ujian. */
export function KartuUjian({ nilai, lulus, onBuka }: PropsKartuUjian) {
  return (
    <Kartu tag="button" kelas="kartu-ujian" aria-label={pesan('ujian.kartu', { nilai })} onClick={onBuka}>
      <Ikon nama="piala" ukuran={28} />
      <span className="kartu-ujian__judul">{pesan('ujian.judul')}</span>
      <Lencana gaya={lulus ? 'benar' : undefined}><Ikon nama={lulus ? 'periksa' : 'pensil'} ukuran={14} />{nilai}</Lencana>
    </Kartu>
  );
}
