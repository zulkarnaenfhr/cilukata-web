// Pengaturan tiap halaman: judul tab browser dan fokus awal (supaya pembaca layar membacakan halaman baru).
import { useEffect, useRef, type RefObject } from 'react';

/** Memindahkan fokus ke elemen `[data-fokus]` pertama, atau judul `h1`, di dalam `akar`. */
export function fokusJudul(akar: HTMLElement | null): void {
  if (!akar) return;
  const sasaran = akar.querySelector<HTMLElement>('[data-fokus]') ?? akar.querySelector<HTMLElement>('h1');
  if (!sasaran) return;
  if (!sasaran.hasAttribute('tabindex')) sasaran.setAttribute('tabindex', '-1');
  sasaran.focus({ preventScroll: true });
}

/**
 * Dipakai halaman: menulis judul tab ("<judul> - Cilukata") dan memindahkan fokus saat halaman terpasang.
 * Mengembalikan `ref` yang dipasang ke elemen akar halaman.
 */
export function useHalaman<E extends HTMLElement = HTMLElement>(judul?: string): RefObject<E | null> {
  const ref = useRef<E>(null);
  useEffect(() => {
    document.title = judul ? `${judul} - Cilukata` : 'Cilukata';
  }, [judul]);
  useEffect(() => {
    fokusJudul(ref.current);
  }, []);
  return ref;
}
