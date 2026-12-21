// Layar singkat dengan panda, judul, keterangan, dan tombol: keterangan sebelum mulai, hasil, dan "Selesai.".
// Judulnya menerima fokus saat muncul supaya pembaca layar membacakannya.
import { Panda } from '@base/components/atoms';
import { useEffect, useRef, type ReactNode } from 'react';
import './layar-pesan.component.css';

/** Pilihan layar pesan. */
export interface PropsLayarPesan {
  judul: string;
  /** Keterangan di bawah judul. */
  isi?: string;
  suasana?: 'senang' | 'berpikir';
  /** Tingkat judul: 1 bila ini judul halaman, 2 bila halaman sudah punya judul. */
  tingkat?: 1 | 2;
  /** Tambahan di bawah keterangan (nilai, daftar) dan tombol. */
  children?: ReactNode;
}

/** Layar pesan. */
export function LayarPesan({ judul, isi, suasana = 'senang', tingkat = 1, children }: PropsLayarPesan) {
  const kepala = useRef<HTMLHeadingElement>(null);
  useEffect(() => { kepala.current?.focus({ preventScroll: true }); }, [judul]);
  const Judul = tingkat === 1 ? 'h1' : 'h2';
  return (
    <div className="layar-pesan">
      <Panda ukuran={110} suasana={suasana} />
      <Judul ref={kepala} className="judul judul--besar" tabIndex={-1} data-fokus>{judul}</Judul>
      {isi ? <p className="layar-pesan__isi">{isi}</p> : null}
      {children}
    </div>
  );
}
