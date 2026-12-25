// Tombol bergaya aplikasi. Ikon di depan teks ditaruh sebagai anak (`<Ikon />`) oleh pemakai.
import type { ReactNode } from 'react';
import './tombol.component.css';

/** Gaya tombol: utama (kuning), kedua (putih), berbahaya (putih bergaris merah), teks (tanpa kotak). */
export type GayaTombol = 'utama' | 'kedua' | 'berbahaya' | 'teks';

/** Pilihan tombol. */
export interface PropsTombol {
  children?: ReactNode;
  gaya?: GayaTombol;
  /** Nama untuk pembaca layar bila isi tombol tidak cukup jelas. */
  label?: string;
  disabled?: boolean;
  /** Kelas tambahan (mis. `btn--kecil`). */
  kelas?: string;
  onKlik?: () => void;
}

/** Tombol bergaya aplikasi (tinggi minimal 52 px lewat CSS). */
export function Tombol({ children, gaya = 'utama', label, disabled, kelas, onKlik }: PropsTombol) {
  return (
    <button type="button" className={`btn btn--${gaya}${kelas ? ` ${kelas}` : ''}`} aria-label={label} disabled={disabled} onClick={onKlik}>
      {children}
    </button>
  );
}
