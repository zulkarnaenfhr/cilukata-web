// Pembantu gaya satu elemen: variabel CSS khusus (mis. `--warna-unit`) yang nilainya berbeda tiap elemen.
import type { CSSProperties } from 'react';

/** Gaya dengan variabel CSS dan, bila perlu, properti biasa. */
export function gayaVar(variabel: Record<`--${string}`, string>, biasa: CSSProperties = {}): CSSProperties {
  return { ...biasa, ...variabel } as CSSProperties;
}
