// Tata letak layar pelajaran: bilah atas, isi soal yang bisa digulir, dan bilah bawah (tombol atau panel umpan).
// Tanpa isi nyata; halaman Pelajaran menaruh kepala, soal, dan tombolnya.
import type { ReactNode, Ref } from 'react';
import './tata-letak-pelajaran.component.css';

/** Kerangka layar pelajaran (`main`). Layar hasil juga memakai kerangka ini tanpa bagian lainnya. */
export function TataLetakPelajaran({ akarRef, kelas, children }: { akarRef?: Ref<HTMLElement>; kelas?: string; children: ReactNode }) {
  return <main ref={akarRef} className={`layar pelajaran-layar${kelas ? ` ${kelas}` : ''}`}>{children}</main>;
}

/** Wilayah isi soal; `isiRef` dipakai halaman untuk menggulir ke atas saat soal berganti. */
export function IsiPelajaran({ isiRef, children }: { isiRef?: Ref<HTMLDivElement>; children: ReactNode }) {
  return <div ref={isiRef} className="pel__isi">{children}</div>;
}

/** Wilayah bawah: tombol Periksa/Lanjut (bergaris atas) atau panel umpan yang mengatur jaraknya sendiri. */
export function BawahPelajaran({ umpan, children }: { umpan?: boolean; children: ReactNode }) {
  return <div className={umpan ? undefined : 'pel__bawah'}>{children}</div>;
}
