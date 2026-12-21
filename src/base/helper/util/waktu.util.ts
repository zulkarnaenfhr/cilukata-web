// Pembantu format waktu.

/** Lama belajar "m:dd". */
export function formatWaktu(detik: number): string {
  const d = Math.max(0, Math.round(detik));
  return `${Math.floor(d / 60)}:${String(d % 60).padStart(2, '0')}`;
}

/** Jam dan menit lokal dari sebuah saat (md), mis. "14.30" (format Indonesia). */
export function formatJam(saat: number): string {
  return new Intl.DateTimeFormat('id-ID', { hour: '2-digit', minute: '2-digit', hour12: false }).format(new Date(saat));
}
