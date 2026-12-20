// Spanduk satu unit di peta (menempel di atas saat digulir): nama unit, judul, jumlah selesai, dan tombol Panduan.
import { Ikon } from '@base/components/atoms';
import { pesan } from '@base/helper/message/id.message';
import { gayaVar } from '@base/helper/util/css.util';
import './spanduk-unit.component.css';

/** Pilihan spanduk. */
export interface PropsSpanduk {
  /** Nama unit, mis. "Unit 1". */
  nama: string;
  /** Tulisan Hanzi unit (kursus Mandarin), bila ada. */
  zh?: string;
  judul: string;
  selesai: number;
  total: number;
  /** Warna unit (kode heksa dari tema). */
  warna: string;
  /** Tombol Panduan hanya ada bila unit punya panduan. */
  onPanduan?: () => void;
}

/** Spanduk unit. */
export function SpandukUnit({ nama, zh, judul, selesai, total, warna, onPanduan }: PropsSpanduk) {
  return (
    <div className="unit__spanduk">
      <div className="unit__kotak" style={gayaVar({ '--warna-unit': warna })}>
        <div className="unit__teks">
          <div className="unit__nama"><span>{nama}</span>{zh ? <span className="hanzi">{`· ${zh}`}</span> : null}</div>
          <div className="unit__judul">{judul}</div>
          <div className="unit__jumlah">{pesan('peta.unit.jumlah', { selesai, total })}</div>
        </div>
        {onPanduan ? (
          <button type="button" className="unit__panduan" aria-label={pesan('peta.bukaPanduan', { unit: nama })} onClick={onPanduan}>
            <Ikon nama="buku" ukuran={22} />{pesan('peta.panduan')}
          </button>
        ) : null}
      </div>
    </div>
  );
}
