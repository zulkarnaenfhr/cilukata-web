// Membaca penyimpanan kemajuan/mode yang punya `subscribe(fn)` lewat `useSyncExternalStore`.
import { useCallback, useRef, useSyncExternalStore } from 'react';

/** Penyimpanan yang bisa dilanggani (`ProgressStore`, `ModeStore`). */
export interface BisaDilanggani {
  subscribe(listener: () => void): () => void;
}

/**
 * Membuat komponen digambar ulang setiap kali `store` berubah. Mengembalikan nomor versi yang naik tiap perubahan;
 * pemakai membaca nilainya langsung dari `store` saat menggambar (mis. `progress.xp`).
 */
export function useLangganan(store: BisaDilanggani): number {
  const versi = useRef(0);
  const langgan = useCallback((tanda: () => void) => store.subscribe(() => { versi.current += 1; tanda(); }), [store]);
  return useSyncExternalStore(langgan, () => versi.current);
}
