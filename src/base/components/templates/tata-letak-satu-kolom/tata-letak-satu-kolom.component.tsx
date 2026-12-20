// Tata letak satu kolom: isi maksimum 700 px di tengah layar (panduan unit, pesan, galat). Tanpa isi nyata.
import type { ReactNode, Ref } from 'react';
import './tata-letak-satu-kolom.component.css';

/** Pilihan tata letak. */
export interface PropsSatuKolom {
  /** Isi diratakan ke tengah (layar pesan dan galat). */
  tengah?: boolean;
  /** Kelas tambahan pada elemen `main`. */
  kelas?: string;
  /** Referensi ke elemen `main` (dipakai `useHalaman` untuk fokus). */
  akarRef?: Ref<HTMLElement>;
  children: ReactNode;
}

/** Tata letak satu kolom. */
export function TataLetakSatuKolom({ tengah, kelas, akarRef, children }: PropsSatuKolom) {
  return <main ref={akarRef} className={`layar${tengah ? ' layar--tengah' : ''}${kelas ? ` ${kelas}` : ''}`}>{children}</main>;
}
