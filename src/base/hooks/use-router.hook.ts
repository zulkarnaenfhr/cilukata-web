// Konteks router hash: halaman memakai `useRouter()` untuk pindah alamat tanpa tahu cara kerja router.
// Penyedianya ada di `@app/router`.
import { createContext, useContext } from 'react';

/** Yang disediakan router kepada halaman. */
export interface RouterApi {
  /** Alamat sekarang, mis. "/peta". */
  path: string;
  /** Pindah ke alamat lain (menambah riwayat). Bila sama dengan sekarang, halaman dibuat ulang. */
  go(path: string): void;
  /** Membuat ulang halaman untuk alamat sekarang dari awal. */
  muatUlang(): void;
  /**
   * Menahan "kembali" atau alamat lain dari browser: alamat dikembalikan, lalu `cegah` dipanggil. `teruskan()` melepas
   * penahan dan menuju tujuan tadi. Menutup atau memuat ulang tab juga diperingatkan. `go()` tidak ditahan.
   * Mengembalikan fungsi untuk berhenti menjaga.
   */
  jaga(cegah: (teruskan: () => void) => void): () => void;
}

/** Konteks yang diisi `Router`. */
export const RouterContext = createContext<RouterApi | null>(null);

/** Mengambil router. Galat bila dipakai di luar `Router`. */
export function useRouter(): RouterApi {
  const router = useContext(RouterContext);
  if (!router) throw new Error('useRouter dipakai di luar Router');
  return router;
}
