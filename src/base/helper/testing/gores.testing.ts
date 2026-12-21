// Pembantu tes menulis: jsdom tidak menghitung ukuran, jadi kotak latihan dianggap 1024 px di pojok layar sehingga
// koordinat penunjuk sama dengan koordinat goresan.
import { fireEvent } from '@testing-library/react';
import { vi } from 'vitest';
import type { Titik } from '@base/entity/kamus.model';

/** Membuat semua elemen SVG berukuran 1024 x 1024 di (0, 0). Kembalikan dengan `vi.restoreAllMocks()`. */
export function pasangUkuranKisi(): void {
  vi.spyOn(Element.prototype, 'getBoundingClientRect').mockReturnValue({ left: 0, top: 0, width: 1024, height: 1024, right: 1024, bottom: 1024, x: 0, y: 0, toJSON: () => ({}) });
}

/** Menggoreskan satu garis melalui titik-titik (kotak 1024). */
export function gores(papan: Element, titik: readonly Titik[]): void {
  const kirim = (jenis: 'pointerDown' | 'pointerMove' | 'pointerUp', t: Titik): void => {
    // jsdom tidak punya `PointerEvent`; `MouseEvent` dengan nama peristiwa penunjuk membawa koordinatnya.
    const nama = jenis.toLowerCase();
    fireEvent(papan, new MouseEvent(nama, { bubbles: true, clientX: t.x, clientY: t.y, button: 0 }));
  };
  kirim('pointerDown', titik[0]!);
  for (const t of titik.slice(1)) kirim('pointerMove', t);
  kirim('pointerUp', titik[titik.length - 1]!);
}
