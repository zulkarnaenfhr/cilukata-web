// Teks yang hanya terbaca pembaca layar (disembunyikan secara visual).
import type { ReactNode } from 'react';
import './sr-saja.component.css';

/** Teks khusus pembaca layar. */
export function SrSaja({ children }: { children: ReactNode }) {
  return <span className="sr-saja">{children}</span>;
}
