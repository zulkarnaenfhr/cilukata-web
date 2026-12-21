// Satu baris topik Video Call: ikon, judul, keterangan, kemajuan cerita, dan tanda "Selesai".
// Topik terkunci tetap terbaca (dengan alasan tertulis) tetapi tidak bisa diketuk.
import { Ikon, Lencana, SrSaja } from '@base/components/atoms';
import { pesan } from '@base/helper/message/id.message';
import { gayaVar } from '@base/helper/util/css.util';
import './baris-topik.component.css';

/** Pilihan baris topik. */
export interface PropsBarisTopik {
  judul: string;
  /** Keterangan, atau alasan bila terkunci. */
  keterangan: string;
  terkunci: boolean;
  /** Sudah pernah diselesaikan. */
  selesai: boolean;
  /** Kemajuan cerita panjang, mis. "Lanjut babak 2 dari 5". */
  kemajuan?: string;
  /** Nama ikon saat terbuka. */
  ikon: string;
  /** Warna lingkaran ikon (dari tema). */
  warna: string;
  onPilih: () => void;
}

/** Baris topik. */
export function BarisTopik({ judul, keterangan, terkunci, selesai, kemajuan, ikon, warna, onPilih }: PropsBarisTopik) {
  return (
    <button type="button" className="baris-topik" disabled={terkunci} style={gayaVar({ '--warna-topik': warna })} onClick={onPilih}>
      <span className="baris-topik__ikon"><Ikon nama={terkunci ? 'kunci' : ikon} ukuran={20} /></span>
      <span className="baris-topik__isi">
        <span className="baris-topik__judul">{judul}</span>
        {terkunci ? <SrSaja>{pesan('panggilan.terkunci')}</SrSaja> : null}
        <span className="baris-topik__keterangan">{keterangan}</span>
        {kemajuan ? <span className="baris-topik__kemajuan">{kemajuan}</span> : null}
        {selesai ? <Lencana gaya="benar"><Ikon nama="periksa" ukuran={14} />{pesan('panggilan.selesaiTopik')}</Lencana> : null}
      </span>
      {terkunci ? null : <Ikon nama="telepon" ukuran={20} />}
    </button>
  );
}
