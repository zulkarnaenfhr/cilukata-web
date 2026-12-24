// Pengaturan lingkungan bawaan (dipakai saat tes dan bila mode Vite tidak punya berkas sendiri).
// Berkas `environment.<mode>.ts` menggantikan berkas ini lewat alias `@env/environment` (lihat vite.config.ts).
// Semua berkas lingkungan harus punya bentuk yang sama.

/** Bentuk pengaturan lingkungan. */
export interface Environment {
  /** Nama lingkungan, mis. "local", "dev", "prod". */
  nama: string;
  /** True untuk hasil bangun yang diterbitkan. */
  produksi: boolean;
  /** Folder materi di bawah alamat dasar aplikasi (berakhiran garis miring). */
  folderData: string;
  /** Proyek Supabase untuk akun; null berarti tanpa akun (tes). Kunci "publishable" memang boleh ada di aplikasi. */
  akun: { url: string; kunci: string; emailSiap?: boolean } | null;
}

/** Proyek Supabase Cilukata, dipakai bersama aplikasi iPhone. */
export const AKUN_CILUKATA = {
  url: 'https://mzmnxqntzgkccxsdgkve.supabase.co',
  kunci: 'sb_publishable_0YjkSHB-BVR7ObYOmdPkYg_kQzOXh07',
  // Pengirim email (SMTP) belum dipasang di proyek ini. Ubah ke true setelah dipasang.
  emailSiap: false,
};

/** Pengaturan bawaan. */
export const environment: Environment = {
  nama: 'default',
  produksi: false,
  folderData: 'data/',
  akun: null,
};
