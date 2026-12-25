// Layar singkat dengan gambar tempat, satu tokoh, lalu lembar berisi judul, keterangan, dan tombol: keterangan sebelum mulai, hasil, dan "Selesai.".
// Judulnya menerima fokus saat muncul supaya pembaca layar membacakannya.
import { Ikon, PanggungDesa, TokohDesa, type NamaLatar, type NamaTokoh } from '@base/components/atoms';
import { useEffect, useRef, type ReactNode } from 'react';
import './layar-pesan.component.css';

/** Pilihan layar pesan. */
export interface PropsLayarPesan {
  judul: string;
  /** Keterangan di bawah judul. */
  isi?: string;
  /** Tempat dan hewan di atas judul (bawaan: panda). */
  tempat?: NamaLatar;
  tokoh?: NamaTokoh;
  /** Tinggi gambar menurut desain. */
  tinggi?: number;
  /** Ikon bulat di samping judul (layar "tidak ada", terkunci, galat). */
  ikon?: string;
  /** Tingkat judul: 1 bila ini judul halaman, 2 bila halaman sudah punya judul. */
  tingkat?: 1 | 2;
  /** Tambahan di bawah keterangan (nilai, daftar) dan tombol. */
  children?: ReactNode;
}

/** Layar pesan. */
export function LayarPesan({ judul, isi, tempat = 'taman', tokoh, tinggi = 340, tingkat = 1, ikon, children }: PropsLayarPesan) {
  const kepala = useRef<HTMLHeadingElement>(null);
  useEffect(() => { kepala.current?.focus({ preventScroll: true }); }, [judul]);
  const Judul = tingkat === 1 ? 'h1' : 'h2';
  return (
    <div className="layar-pesan">
      <PanggungDesa tempat={tempat} tinggi={tinggi} kelas="panggung-desa--pesan">
        <TokohDesa nama={tokoh ?? 'panda'} ukuran={tinggi >= 440 || tempat === 'kota' ? 190 : 170} />
      </PanggungDesa>
      <div className="layar-pesan__lembar">
      <div className={ikon ? 'layar-pesan__kepala' : 'layar-pesan__teks'}>
        {ikon ? <span className="layar-pesan__ikon" data-ikon={ikon}><Ikon nama={ikon} ukuran={20} /></span> : null}
        <div className="layar-pesan__teks">
          <Judul ref={kepala} className="judul judul--besar" tabIndex={-1} data-fokus>{judul}</Judul>
          {isi ? <p className="layar-pesan__isi">{isi}</p> : null}
        </div>
      </div>
      {children}
      </div>
    </div>
  );
}
