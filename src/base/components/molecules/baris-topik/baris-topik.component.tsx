// Satu baris topik Video Call: potret penjaga, judul, keterangan, kemajuan cerita, dan tanda "Selesai".
// Topik terkunci tetap terbaca (dengan alasan tertulis) tetapi tidak bisa diketuk.
import { FotoHewan, Ikon, Lencana, SrSaja, type NamaTokoh } from '@base/components/atoms';
import { pesan } from '@base/helper/message/id.message';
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
  /** Hewan penjaga baris (hiasan). */
  hewan: NamaTokoh;
  onPilih: () => void;
}

/** Baris topik. */
export function BarisTopik({ judul, keterangan, terkunci, selesai, kemajuan, hewan, onPilih }: PropsBarisTopik) {
  return (
    <button type="button" className="baris-topik" disabled={terkunci} onClick={onPilih}>
      <FotoHewan nama={hewan} />
      <span className="baris-topik__isi">
        <span className="baris-topik__judul">{judul}</span>
        {terkunci ? <SrSaja>{pesan('panggilan.terkunci')}</SrSaja> : null}
        <span className="baris-topik__keterangan">{keterangan}</span>
        {kemajuan ? <span className="baris-topik__kemajuan">{kemajuan}</span> : null}
        {selesai ? <Lencana gaya="benar"><Ikon nama="periksa" ukuran={14} />{pesan('panggilan.selesaiTopik')}</Lencana> : null}
      </span>
      <Ikon nama={terkunci ? 'kunci' : 'kembali'} ukuran={16} />
    </button>
  );
}
