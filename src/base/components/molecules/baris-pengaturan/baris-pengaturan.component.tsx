// Satu baris pengaturan di Profil: judul, keterangan, dan satu kendali di kanan (biasanya saklar) ditaruh sebagai anak.
import { Kartu } from '@base/components/atoms';
import type { ReactNode } from 'react';
import './baris-pengaturan.component.css';

/** Pilihan baris. */
export interface PropsBarisPengaturan {
  judul: string;
  /** Keterangan di bawah judul; boleh berupa teks atau elemen kecil. */
  keterangan?: ReactNode;
  /** Kendali di kanan (saklar, tombol). */
  children?: ReactNode;
  /** Keterangan memakai warna penekanan (mis. "Nonaktif sampai 14.30"). */
  tekankan?: boolean;
}

/** Baris pengaturan dalam kartu. */
export function BarisPengaturan({ judul, keterangan, children, tekankan }: PropsBarisPengaturan) {
  return (
    <Kartu kelas="baris-pengaturan">
      <div className="baris-pengaturan__teks">
        <p className="baris-pengaturan__judul">{judul}</p>
        {keterangan ? <p className={`baris-pengaturan__ket${tekankan ? ' baris-pengaturan__ket--tekan' : ''}`}>{keterangan}</p> : null}
      </div>
      {children}
    </Kartu>
  );
}
