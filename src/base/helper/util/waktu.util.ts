// Pembantu format waktu.
import { lokalTampilan } from '@base/helper/message/tampilan.message';

/** Lama belajar "m:dd". */
export function formatWaktu(detik: number): string {
  const d = Math.max(0, Math.round(detik));
  return `${Math.floor(d / 60)}:${String(d % 60).padStart(2, '0')}`;
}

/** Jam dan menit lokal dari sebuah saat (md): "14.30" (Indonesia) atau "14:30" (Inggris). */
export function formatJam(saat: number): string {
  return new Intl.DateTimeFormat(lokalTampilan(), { hour: '2-digit', minute: '2-digit', hour12: false }).format(new Date(saat));
}
