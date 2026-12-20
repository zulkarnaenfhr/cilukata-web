// Lencana kecil: status, hadiah, atau tingkat. Ikon (bila ada) ditaruh sebagai anak oleh pemakai.
import type { ReactNode } from 'react';
import './lencana.component.css';

/** Warna lencana. */
export type GayaLencana = 'pilihan' | 'benar' | 'hadiah' | 'nonaktif';

/** Lencana kecil. */
export function Lencana({ gaya = 'pilihan', children }: { gaya?: GayaLencana; children: ReactNode }) {
  return <span className={`lencana lencana--${gaya}`}>{children}</span>;
}
