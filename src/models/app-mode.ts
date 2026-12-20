// Siapa yang memakai aplikasi. Padanan `AppMode` di iOS. "Belum dipilih" dibatasi sama seperti Anak.

/** Mode pemakai. Nilai ini juga yang disimpan di penyimpanan browser. */
export type AppMode = 'belumDipilih' | 'anak' | 'dewasa';

/** Semua mode yang sah. */
export const ALL_MODES: readonly AppMode[] = ['belumDipilih', 'anak', 'dewasa'];

/** True bila teks adalah salah satu mode yang sah (dipakai saat membaca data tersimpan). */
export function isAppMode(value: unknown): value is AppMode {
  return value === 'belumDipilih' || value === 'anak' || value === 'dewasa';
}

/** True bila mode membatasi isi (saringan materi dan soal bicara mati). Hanya Dewasa yang tidak dibatasi. */
export function isRestricted(mode: AppMode): boolean {
  return mode !== 'dewasa';
}
