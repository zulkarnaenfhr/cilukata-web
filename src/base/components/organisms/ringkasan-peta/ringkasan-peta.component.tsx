// Isi panel samping peta di layar lebar sebelum ada pelajaran yang dipilih: pelajaran berikutnya, lalu isi tambahan
// dari halaman (album stiker).
// Di layar sempit panel ini tidak tampil; albumnya ada di Profil.
import { Kartu, Tombol, TokohDesa } from '@base/components/atoms';
import { pesan } from '@base/helper/message/id.message';
import type { ReactNode } from 'react';
import './ringkasan-peta.component.css';

/** Bahan ringkasan. */
export interface PropsRingkasanPeta {
  /** Judul pelajaran berikutnya; null bila semua sudah selesai. */
  judul: string | null;
  /** Isi tambahan di bawah kartu (album stiker). */
  children?: ReactNode;
  onLanjut: () => void;
}

/** Ringkasan di samping peta. */
export function RingkasanPeta({ judul, children, onLanjut }: PropsRingkasanPeta) {
  return (
    <div className="ringkasan-peta">
      {judul ? (
        <Kartu kelas="ringkasan-peta__kartu">
          <TokohDesa nama="panda" ukuran={115} />
          <div>
            <p className="teks-kedua">{pesan('peta.ringkasan.berikut')}</p>
            <h2 className="ringkasan-peta__judul">{judul}</h2>
          </div>
          <Tombol onKlik={onLanjut}>{pesan('peta.ringkasan.lanjut')}</Tombol>
        </Kartu>
      ) : null}
      {children}
      <p className="mulai__kosong">{pesan('peta.pilihPelajaran')}</p>
    </div>
  );
}
