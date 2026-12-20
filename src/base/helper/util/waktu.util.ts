// Pembantu format waktu.

/** Lama belajar "m:dd". */
export function formatWaktu(detik: number): string {
  const d = Math.max(0, Math.round(detik));
  return `${Math.floor(d / 60)}:${String(d % 60).padStart(2, '0')}`;
}
