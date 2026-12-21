// Pilihan satu dari beberapa kartu besar (bahasa yang dipelajari, Mode Anak/Dewasa). Bentuknya `radiogroup`:
// hanya pilihan yang aktif bisa dituju dengan Tab, panah kiri/kanan/atas/bawah memindahkan dan memilih.
import { Kartu } from '@base/components/atoms';
import { useRef, type KeyboardEvent } from 'react';
import './grup-pilihan.component.css';

/** Satu pilihan. */
export interface ButirPilihan {
  id: string;
  judul: string;
  /** Tulisan kecil di bawah judul. */
  keterangan?: string;
  /** Hiasan di atas judul (mis. huruf 中). Disembunyikan dari pembaca layar. */
  hiasan?: string;
  /** Nama lengkap untuk pembaca layar bila berbeda dari judul. */
  label?: string;
}

/** Pilihan grup. */
export interface PropsGrupPilihan {
  /** Nama grup untuk pembaca layar. */
  nama: string;
  pilihan: readonly ButirPilihan[];
  terpilih: string;
  onPilih: (id: string) => void;
}

/** Grup kartu pilihan tunggal. */
export function GrupPilihan({ nama, pilihan, terpilih, onPilih }: PropsGrupPilihan) {
  const akar = useRef<HTMLDivElement>(null);

  /** Panah memindahkan pilihan dan fokus ke tetangganya (berputar di ujung). */
  const tekan = (e: KeyboardEvent, indeks: number): void => {
    const geser = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0;
    if (geser === 0) return;
    e.preventDefault();
    const ke = (indeks + geser + pilihan.length) % pilihan.length;
    onPilih(pilihan[ke]!.id);
    akar.current?.querySelectorAll<HTMLElement>('[role="radio"]')[ke]?.focus();
  };

  return (
    <div ref={akar} className="grup-pilihan" role="radiogroup" aria-label={nama}>
      {pilihan.map((p, i) => {
        const aktif = p.id === terpilih;
        return (
          <Kartu
            key={p.id} tag="button" kelas={`grup-pilihan__butir${aktif ? ' grup-pilihan__butir--aktif' : ''}`}
            role="radio" aria-checked={aktif} aria-label={p.label} tabIndex={aktif ? 0 : -1}
            onClick={() => onPilih(p.id)} onKeyDown={(e) => tekan(e, i)}
          >
            {p.hiasan ? <span className="grup-pilihan__hiasan hanzi" aria-hidden="true">{p.hiasan}</span> : null}
            <span className="grup-pilihan__judul">{p.judul}</span>
            {p.keterangan ? <span className="grup-pilihan__ket">{p.keterangan}</span> : null}
          </Kartu>
        );
      })}
    </div>
  );
}
