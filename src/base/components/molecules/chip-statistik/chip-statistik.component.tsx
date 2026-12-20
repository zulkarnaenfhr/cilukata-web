// Satu butir statistik di atas peta (target harian, hari beruntun, XP): isi bergambar dengan nama lengkap untuk pembaca layar.
import type { ReactNode } from 'react';
import './chip-statistik.component.css';

/** Pilihan chip. */
export interface PropsChip {
  /** Nama lengkap untuk pembaca layar (isi chip hanya angka dan gambar). */
  label: string;
  /** Warna redup (mis. hari beruntun nol). */
  redup?: boolean;
  /** Warna XP. */
  xp?: boolean;
  children: ReactNode;
}

/** Chip statistik. */
export function ChipStatistik({ label, redup, xp, children }: PropsChip) {
  const kelas = ['statistik__item', redup ? 'statistik__redup' : '', xp ? 'statistik__xp' : ''].filter(Boolean).join(' ');
  return <div className={kelas} role="img" aria-label={label}>{children}</div>;
}
