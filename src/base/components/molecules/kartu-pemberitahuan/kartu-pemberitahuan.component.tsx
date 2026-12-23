// Kartu pemberitahuan singkat di atas layar utama: judul, isi, satu tombol aksi, dan tombol tutup bila boleh ditutup.
// Dipakai untuk "Versi baru tersedia" dan petunjuk "Pasang di layar utama".
import { Ikon, Kartu, Tombol } from '@base/components/atoms';
import { pesan } from '@base/helper/message/id.message';
import type { ReactNode } from 'react';
import './kartu-pemberitahuan.component.css';

/** Pilihan kartu. */
export interface PropsKartuPemberitahuan {
  judul: string;
  isi: string;
  /** Tombol aksi (mis. "Perbarui sekarang"). */
  aksi?: { teks: string; onKlik: () => void };
  /** Bila diberi, kartu punya tombol tutup bernama `labelTutup`. */
  onTutup?: () => void;
  labelTutup?: string;
  /** Isi tambahan di bawah teks (mis. tombol pasang). */
  children?: ReactNode;
}

/** Kartu pemberitahuan. Bernama sesuai judulnya untuk pembaca layar. */
export function KartuPemberitahuan({ judul, isi, aksi, onTutup, labelTutup = pesan('umum.tutup'), children }: PropsKartuPemberitahuan) {
  return (
    <Kartu tag="section" kelas="pemberitahuan" aria-label={judul}>
      <div className="pemberitahuan__kepala">
        <p className="pemberitahuan__judul">{judul}</p>
        {onTutup ? <button type="button" className="pemberitahuan__tutup" aria-label={labelTutup} onClick={onTutup}><Ikon nama="silang" ukuran={18} /></button> : null}
      </div>
      <p className="pemberitahuan__isi">{isi}</p>
      {aksi ? <Tombol kelas="btn--kecil" onKlik={aksi.onKlik}>{aksi.teks}</Tombol> : null}
      {children}
    </Kartu>
  );
}
