// Kepala halaman: gambar tempat selebar layar, dengan tombol kembali dan pil judul melayang di atasnya.
// Isi halaman diletakkan di `.lembar` sesudahnya.
import { PanggungDesa, type NamaLatar } from '@base/components/atoms';
import type { ReactNode } from 'react';

export interface PropsKepalaGambar {
  tempat: NamaLatar;
  kembali?: ReactNode;
  pil?: string;
  /** Tinggi gambar menurut desain; bawaan 240. */
  tinggi?: number;
  /** Tokoh yang berdiri di gambar. */
  children: ReactNode;
}

export function KepalaGambar({ tempat, tinggi, kembali, pil, children }: PropsKepalaGambar) {
  return (
    <div className="kepala-gambar">
      <PanggungDesa tempat={tempat} tinggi={tinggi} kelas="panggung-desa--penuh">{children}</PanggungDesa>
      {kembali || pil ? <div className="atas">{kembali}{pil ? <span className="pil">{pil}</span> : null}</div> : null}
    </div>
  );
}
