// Kartu pemberitahuan singkat di atas layar utama: judul, isi, satu tombol aksi, dan tombol tutup bila boleh ditutup.
// Dipakai untuk "Versi baru tersedia" dan petunjuk "Pasang di layar utama".
import { Ikon, Kartu, Tombol } from '@base/components/atoms';
import { pesan } from '@base/helper/message/id.message';
import type { ReactNode } from 'react';
import './kartu-pemberitahuan.component.css';

/** Pilihan kartu. */
export interface PropsKartuPemberitahuan {
  judul: string;
  /** Paragraf penjelasan; tanpa ini kartu hanya berisi judul dan tombol. */
  isi?: string;
  /** Tombol aksi (mis. "Perbarui sekarang"). */
  aksi?: { teks: string; onKlik: () => void };
  /** Bila diberi, kartu punya tombol tutup bernama `labelTutup`. */
  onTutup?: () => void;
  labelTutup?: string;
  /** Isi tambahan di bawah teks (mis. tombol pasang). */
  children?: ReactNode;
  /** Satu baris saja: tombol dan tutup; judul hanya untuk pembaca layar. */
  ringkas?: boolean;
}

/** Kartu pemberitahuan. Bernama sesuai judulnya untuk pembaca layar. */
export function KartuPemberitahuan({ judul, isi, aksi, onTutup, labelTutup = pesan('umum.tutup'), children, ringkas = false }: PropsKartuPemberitahuan) {
  const tutup = onTutup ? <button type="button" className="pemberitahuan__tutup" aria-label={labelTutup} onClick={onTutup}><Ikon nama="silang" ukuran={18} /></button> : null;
  const tombol = aksi ? <Tombol gaya={ringkas ? 'kedua' : undefined} kelas="btn--kecil" onKlik={aksi.onKlik}>{aksi.teks}</Tombol> : null;
  const paragraf = isi ? <p className="pemberitahuan__isi">{isi}</p> : null;
  if (ringkas) {
    return (
      <section className="pemberitahuan pemberitahuan--ringkas" aria-label={judul}>
        <p className="sr-saja">{judul}</p>
        {tombol}
        {children}
        {tutup}
        {paragraf}
      </section>
    );
  }
  return (
    <Kartu tag="section" kelas="pemberitahuan" aria-label={judul}>
      <div className="pemberitahuan__kepala">
        <p className="pemberitahuan__judul">{judul}</p>
        {tutup}
      </div>
      {paragraf}
      {tombol}
      {children}
    </Kartu>
  );
}
