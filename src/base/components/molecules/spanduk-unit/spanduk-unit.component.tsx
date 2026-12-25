// Kepala satu unit: tombol kembali dan Panduan, Hanzi unit, judul, nama unit, dan jumlah selesai.
import { Ikon } from '@base/components/atoms';
import { pesan } from '@base/helper/message/id.message';
import type { ReactNode } from 'react';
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
  /** Tautan kembali ke tingkatnya. */
  kembali?: ReactNode;
  /** Tombol Panduan hanya ada bila unit punya panduan. */
  onPanduan?: () => void;
}

/** Spanduk unit. */
export function SpandukUnit({ nama, zh, judul, selesai, total, kembali, onPanduan }: PropsSpanduk) {
  return (
    <div className="unit__spanduk">
      <div className="unit__atas">
        {kembali}
        {onPanduan ? (
          <button type="button" className="pil unit__panduan" aria-label={pesan('peta.bukaPanduan', { unit: nama })} onClick={onPanduan}>
            <Ikon nama="buku" ukuran={16} />{pesan('peta.panduan')}
          </button>
        ) : null}
      </div>
      <div className="unit__kepala">
        {zh ? <span className="unit__huruf pajang">{zh}</span> : null}
        <div>
          <div className="unit__judul">{judul}</div>
          <div className="unit__ket"><span className="unit__nama">{nama}</span>{', '}<span className="unit__jumlah">{pesan('peta.unit.jumlah', { selesai, total })}</span></div>
        </div>
      </div>
    </div>
  );
}
