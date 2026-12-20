// Pembatas galat: menangkap galat saat halaman memuat data atau menggambar, lalu menampilkan halaman galat
// dengan tombol "Coba lagi" (yang membuat ulang halaman).
import { Component, type ReactNode } from 'react';

/** Properti pembatas. */
interface Props {
  /** Isi pengganti bila terjadi galat. */
  cadangan: (galat: unknown) => ReactNode;
  children: ReactNode;
}

/** Keadaan pembatas: galat yang tertangkap. */
interface Keadaan {
  galat: unknown;
  ada: boolean;
}

/** Pembatas galat (harus berupa kelas: React belum punya padanannya untuk fungsi). */
export class PembatasGalat extends Component<Props, Keadaan> {
  state: Keadaan = { galat: null, ada: false };

  static getDerivedStateFromError(galat: unknown): Keadaan {
    return { galat, ada: true };
  }

  render(): ReactNode {
    return this.state.ada ? this.props.cadangan(this.state.galat) : this.props.children;
  }
}
