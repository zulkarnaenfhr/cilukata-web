// Menyimpan aplikasi ke layar utama: cara yang berlaku di perangkat ini, dan tawaran pasang dari browser.

/**
 * - terpasang: sudah dibuka dari layar utama
 * - langsung: browser punya dialog pasang sendiri (Chrome, Edge)
 * - ios: lewat tombol Bagikan
 * - android: lewat menu browser
 * - dalam-aplikasi: browser di dalam aplikasi lain, harus dibuka di Safari atau Chrome dulu
 * - desktop: komputer
 */
export type CaraPasang = 'terpasang' | 'langsung' | 'ios' | 'android' | 'dalam-aplikasi' | 'desktop';

/** Bagian peristiwa `beforeinstallprompt` yang dipakai. */
export interface PromptPasang {
  prompt(): Promise<unknown>;
  readonly userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}
