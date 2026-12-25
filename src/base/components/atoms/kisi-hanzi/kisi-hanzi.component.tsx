// Kotak latihan bergaris bantu (米字格) untuk menggambar aksara: isinya (path SVG) ditaruh sebagai anak,
// dalam koordinat 1024 x 1024 dengan y ke bawah.
import { SISI_GORESAN } from '@base/entity/kamus.model';
import type { ReactNode, SVGProps } from 'react';
import './kisi-hanzi.component.css';

/** Atribut tambahan diteruskan ke elemen `svg` (mis. penangan penunjuk pada papan tulis). */
export interface PropsKisiHanzi extends SVGProps<SVGSVGElement> {
  /** Sisi kotak dalam px (mengecil bila layar lebih sempit). */
  ukuran: number;
  /** Nama untuk pembaca layar. */
  label: string;
  /** Kelas tambahan. */
  kelas?: string;
  children?: ReactNode;
}

/** Kotak bergaris bantu. */
export function KisiHanzi({ ukuran, label, kelas, children, ...atribut }: PropsKisiHanzi) {
  const s = SISI_GORESAN;
  return (
    <svg
      {...atribut} className={`kisi${kelas ? ` ${kelas}` : ''}`} viewBox={`0 0 ${s} ${s}`} width={ukuran} height={ukuran}
      role="img" aria-label={label}
    >
      <path className="kisi__garis" d={`M${s / 2} 0V${s}M0 ${s / 2}H${s}M0 0L${s} ${s}M${s} 0L0 ${s}`} />
      <rect className="kisi__tepi" x="4" y="4" width={s - 8} height={s - 8} rx="52" />
      {children}
    </svg>
  );
}
