// Antarmuka PWA (pemasangan dan pembaruan aplikasi) yang dipakai layar. Yang nyata: `PwaService` (service worker browser).
// Dipisah supaya layar dan tes tidak bergantung pada browser.

/**
 * Keadaan aplikasi offline:
 * - tidak-aktif: browser tidak mendukung, atau tidak didaftarkan (server pengembangan)
 * - mendaftar: service worker sedang dipasang, kerangka dan materi belum selesai disimpan
 * - siap-offline: semua sudah tersimpan, aplikasi bisa dibuka tanpa internet
 * - pembaruan: versi baru sudah diunduh dan menunggu pelajar menekan "Perbarui sekarang"
 */
export type StatusPwa = 'tidak-aktif' | 'mendaftar' | 'siap-offline' | 'pembaruan';

/** Keadaan dan tindakan PWA. */
export interface PwaPort {
  readonly status: StatusPwa;
  /** Mendaftar pendengar perubahan status. Mengembalikan fungsi berhenti. */
  subscribe(listener: () => void): () => void;
  /** Mengaktifkan versi baru lalu memuat ulang halaman. Tidak berbuat apa-apa bila tidak ada versi baru. */
  perbarui(): void;
}

/** PWA kosong: tidak aktif (bawaan sebelum yang nyata dipasang, dan untuk tes). */
export const PWA_KOSONG: PwaPort = {
  status: 'tidak-aktif',
  subscribe: () => () => {},
  perbarui() {},
};
