// Tata letak induk-rincian: daftar di kiri dan rincian di kanan di layar lebar (>= 900 px, seperti iPad);
// di layar sempit rincian menjadi lembar bawah yang menutupi daftar. Tanpa isi nyata: isinya diberikan halaman.
import { pesan } from '@base/helper/message/id.message';
import type { KeyboardEvent, ReactNode, Ref } from 'react';
import './tata-letak-induk-rincian.component.css';

/** Pilihan tata letak. */
export interface PropsIndukRincian {
  /** Judul halaman untuk pembaca layar (`h1`). */
  judul: ReactNode;
  /** Bagian tetap di atas daftar (statistik, peringatan). */
  kepala: ReactNode;
  /** Isi daftar yang bisa digulir. */
  daftar: ReactNode;
  /** Bagian tetap di bawah daftar (tombol Main). */
  bawah: ReactNode;
  /** Isi kolom rincian (panel mulai atau keterangan kosong). */
  rincian: ReactNode;
  /** Rincian terbuka: di layar sempit tampil sebagai lembar bawah. */
  lembarTerbuka: boolean;
  /** Rincian menutupi daftar sehingga pembaca layar diberi tahu bahwa ia kotak dialog. */
  rincianModal: boolean;
  onTutupLembar: () => void;
  onKeyDown?: (e: KeyboardEvent) => void;
  akarRef?: Ref<HTMLElement>;
  /** Elemen tambahan di dalam akar (mis. kotak tanya). */
  children?: ReactNode;
}

/** Tata letak induk-rincian. */
export function TataLetakIndukRincian(p: PropsIndukRincian) {
  return (
    <main ref={p.akarRef} className={`peta${p.lembarTerbuka ? ' peta--lembar' : ''}`} onKeyDown={p.onKeyDown}>
      <div className="peta__kolom">
        {p.judul}
        <div>{p.kepala}</div>
        <div className="peta__gulir">{p.daftar}</div>
        <div className="peta__bawah">{p.bawah}</div>
      </div>
      <button type="button" className="latar-lembar" aria-label={pesan('peta.tutupRingkasan')} tabIndex={-1} onClick={p.onTutupLembar} />
      <aside className="peta__detail" aria-label={pesan('peta.ringkasan')} role={p.rincianModal ? 'dialog' : undefined} aria-modal={p.rincianModal ? 'true' : undefined}>
        {p.rincian}
      </aside>
      {p.children}
    </main>
  );
}
