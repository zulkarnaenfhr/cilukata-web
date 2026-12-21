// Antarmuka notifikasi browser yang dipakai layar dan pengingat. Yang nyata: `NotifBrowser` di `reminder.service`.
// Dipisah supaya layar dan tes tidak bergantung pada browser.

/** Izin notifikasi: belum ditanya, diizinkan, atau ditolak. */
export type IzinNotif = 'default' | 'granted' | 'denied';

/** Notifikasi milik browser. */
export interface NotifPort {
  /** Browser punya notifikasi. */
  readonly didukung: boolean;
  izin(): IzinNotif;
  /** Meminta izin (harus dari ketukan pelajar). */
  minta(): Promise<IzinNotif>;
  /** Menampilkan satu notifikasi. Tidak pernah melempar galat. */
  tampilkan(judul: string, isi: string): Promise<void>;
}

/** Tanpa notifikasi (bawaan sebelum yang nyata dipasang, dan untuk tes). */
export const NOTIF_KOSONG: NotifPort = {
  didukung: false,
  izin: () => 'denied',
  minta: async () => 'denied',
  tampilkan: async () => {},
};
