// Bilah bawah peta: tombol "Main" untuk pelajaran sekarang (dengan tombol "ke pelajaran saat ini"),
// atau kartu penutup bila semua pelajaran sudah dilewati.
import { Ikon, Kartu, Panda, Tombol } from '@base/components/atoms';
import { pesan } from '@base/helper/message/id.message';
import './bilah-main.component.css';

/** Pilihan bilah. */
export interface PropsBilahMain {
  /** Judul pelajaran sekarang; null bila semua sudah selesai. */
  judulSekarang: string | null;
  onMain: () => void;
  onKeSekarang: () => void;
}

/** Bilah Main. */
export function BilahMain({ judulSekarang, onMain, onKeSekarang }: PropsBilahMain) {
  if (judulSekarang === null) {
    return (
      <div className="main-bar">
        <Kartu kelas="main-bar__selesai"><Panda ukuran={52} suasana="senang" />{pesan('peta.semuaSelesai')}</Kartu>
      </div>
    );
  }
  return (
    <div className="main-bar">
      <div className="main-bar__baris">
        <button type="button" className="btn btn--utama main-bar__main" aria-label={pesan('peta.main.aria', { judul: judulSekarang })} onClick={onMain}>
          <span>{pesan('peta.main')}</span><small>{judulSekarang}</small>
        </button>
        <Tombol gaya="kedua" kelas="main-bar__lokasi" label={pesan('peta.keSaatIni')} onKlik={onKeSekarang}><Ikon nama="lokasi" ukuran={22} /></Tombol>
      </div>
    </div>
  );
}
