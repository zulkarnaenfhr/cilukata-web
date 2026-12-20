// Menjadwalkan kerja nanti yang otomatis dibatalkan saat komponen dilepas (mis. pindah soal atau pindah halaman).
import { useCallback, useEffect, useRef } from 'react';

/** Mengembalikan fungsi `tunda(ms, fn)`; semua jadwal yang belum jalan dibatalkan saat komponen dilepas. */
export function useTunda(): (ms: number, fn: () => void) => void {
  const jadwal = useRef(new Set<number>());
  useEffect(() => {
    const aktif = jadwal.current;
    return () => { for (const id of aktif) window.clearTimeout(id); aktif.clear(); };
  }, []);
  return useCallback((ms, fn) => {
    const id = window.setTimeout(() => { jadwal.current.delete(id); fn(); }, ms);
    jadwal.current.add(id);
  }, []);
}
