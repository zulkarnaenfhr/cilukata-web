// Memuat data sebelum halaman tampil (biasanya hasil sebuah resolver). Selama menunggu hasilnya `null`;
// bila gagal, galatnya dilempar ke pembatas galat di kerangka aplikasi (yang menampilkan "Coba lagi").
import { useEffect, useState, type DependencyList } from 'react';

/** Keadaan pemuatan: belum selesai (null), berhasil, atau gagal. */
type Keadaan<T> = { data: T } | { galat: unknown } | null;

/**
 * Menjalankan `muat` saat komponen dipasang (dan tiap `deps` berubah). Hasil lama dibuang bila komponen sudah dilepas
 * atau alamat berpindah, jadi layar yang terlambat tidak pernah tampil.
 */
export function usePemuat<T>(muat: () => Promise<T>, deps: DependencyList): T | null {
  const [keadaan, setKeadaan] = useState<Keadaan<T>>(null);
  useEffect(() => {
    let batal = false;
    setKeadaan(null);
    muat().then(
      (data) => { if (!batal) setKeadaan({ data }); },
      (galat: unknown) => { if (!batal) setKeadaan({ galat }); },
    );
    return () => { batal = true; };
  }, deps);
  if (keadaan && 'galat' in keadaan) throw keadaan.galat;
  return keadaan ? keadaan.data : null;
}
