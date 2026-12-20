// Hook kecil yang melaporkan draf jawaban sebuah soal ke halaman pelajaran setiap kali isinya berubah.
import { useEffect } from 'react';
import type { Draf } from './soal.model';

/** Melaporkan `draf` lewat `ubahDraf`. Diperbarui hanya bila salah satu isinya berubah (bukan tiap gambar ulang). */
export function useLaporDraf(ubahDraf: (draf: Draf) => void, draf: Draf): void {
  const { siap, benar, jawabanBenar } = draf;
  useEffect(() => { ubahDraf({ siap, benar, jawabanBenar }); }, [ubahDraf, siap, benar, jawabanBenar]);
}
