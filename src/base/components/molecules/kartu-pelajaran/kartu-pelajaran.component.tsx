// Satu pelajaran di jalur peta: batu pijakan (status), papan nama berisi judul, status, dan kata intipan atau ikon.
// Seluruhnya satu tombol; mengetuknya membuka panel mulai.
import { label } from '@base/helper/message/label.message';
import { Ikon, Kartu, Lencana, Panda, Stiker, type GayaLencana } from '@base/components/atoms';
import type { JenisStiker } from '@service/stiker.service';
import type { Lesson } from '@base/entity/course.model';
import { ikonDariMateri } from '@base/helper/constants/ikon.constants';
import { pesan, type KunciPesan } from '@base/helper/message/id.message';
import { adaAksara } from '@base/helper/util/teks.util';
import type { LessonStatus } from '@service/progress-store.service';
import './kartu-pelajaran.component.css';

/** Tulisan, ikon, dan warna lencana tiap status pelajaran (sama dengan `LessonStatus` di iOS). */
const STATUS: Record<LessonStatus, { label: KunciPesan; ikon: string; gaya: GayaLencana }> = {
  selesai: { label: 'status.selesai', ikon: 'periksa', gaya: 'benar' },
  sekarang: { label: 'status.sekarang', ikon: 'main', gaya: 'hadiah' },
  terbuka: { label: 'status.terbuka', ikon: 'kunciTerbuka', gaya: 'pilihan' },
  dilewati: { label: 'status.dilewati', ikon: 'lompat', gaya: 'nonaktif' },
  terkunci: { label: 'status.terkunci', ikon: 'kunci', gaya: 'nonaktif' },
};

/** Pilihan kartu pelajaran. */
export interface PropsKartuPelajaran {
  lesson: Pick<Lesson, 'id' | 'title' | 'icon'>;
  status: LessonStatus;
  /** Kata yang diintipkan (satu kata dari contoh pelajaran), atau null. */
  kata: string | null;
  /** Pelajar baru: panda hanya di sapaan, bukan di kartu "Sekarang". */
  pelajarBaru: boolean;
  /** Stiker yang sudah didapat dari pelajaran ini. */
  stiker?: JenisStiker;
  onPilih: () => void;
}

/** Kartu pelajaran. */
export function KartuPelajaran({ lesson, status, kata, pelajarBaru, stiker, onPilih }: PropsKartuPelajaran) {
  const info = STATUS[status];
  const teksStatus = pesan(info.label);
  const judul = label(lesson.title);
  const nama = status === 'selesai' && kata
    ? pesan('peta.kartu.namaKata', { judul, status: teksStatus.toLowerCase(), kata })
    : pesan('peta.kartu.nama', { judul, status: teksStatus.toLowerCase() });
  return (
    <Kartu tag="button" kelas="kartu-pelajaran" sekarang={status === 'sekarang'} data-pelajaran={lesson.id} data-status={status} aria-label={nama} onClick={onPilih}>
      <span className="batu" aria-hidden="true">
        <Ikon nama={info.ikon} ukuran={status === 'sekarang' ? 34 : 28} />
        {stiker ? <span className="batu__stiker"><Stiker jenis={stiker} ukuran={26} /></span> : null}
        {/* Panda hanya satu di peta: di sapaan untuk pelajar baru, selain itu di batu "sekarang". */}
        {status === 'sekarang' && !pelajarBaru ? <Panda ukuran={50} /> : null}
        {status === 'sekarang' ? <span className="batu__ajakan">{pesan('peta.ayo')}</span> : null}
      </span>
      <span className="papan-nama">
      <span className="kartu-pelajaran__teks">
        <span className="kartu-pelajaran__judul">{judul}</span>
        <Lencana gaya={info.gaya}><Ikon nama={info.ikon} ukuran={14} />{teksStatus}</Lencana>
      </span>
      <span className="kartu-pelajaran__kanan">
        {kata ? (
          <span className={`kata-intip${adaAksara(kata) ? ' kata-intip--hanzi' : ''}${status !== 'selesai' ? ' kata-intip--tutup' : ''}`} aria-hidden="true">{kata}</span>
        ) : (
          <Ikon nama={ikonDariMateri(lesson.icon)} ukuran={26} />
        )}
      </span>
      </span>
    </Kartu>
  );
}
