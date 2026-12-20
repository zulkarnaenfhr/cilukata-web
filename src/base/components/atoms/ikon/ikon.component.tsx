// Ikon garis sederhana (SVG). Bentuknya ada di `@base/helper/constants/ikon.constants`.
import { BENTUK } from '@base/helper/constants/ikon.constants';
import './ikon.component.css';

/** Pilihan ikon. */
export interface PropsIkon {
  /** Nama ikon (lihat `daftarIkon()`); yang tidak dikenal memakai `buku`. */
  nama: string;
  /** Sisi ikon dalam px. */
  ukuran?: number;
}

/**
 * Ikon sebagai `<span>` berisi SVG. Ikon hanya hiasan: disembunyikan dari pembaca layar,
 * jadi tombol atau teks di sekitarnya yang harus punya nama.
 */
export function Ikon({ nama, ukuran = 20 }: PropsIkon) {
  // Isi SVG selalu dari tabel tetap `BENTUK` (bukan dari materi atau masukan pelajar), jadi aman sebagai HTML.
  const isi = BENTUK[nama] ?? BENTUK.buku!;
  return (
    <span className="ikon" aria-hidden="true">
      <svg
        viewBox="0 0 24 24" width={ukuran} height={ukuran} fill="none" stroke="currentColor"
        strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" focusable="false"
        dangerouslySetInnerHTML={{ __html: isi }}
      />
    </span>
  );
}
