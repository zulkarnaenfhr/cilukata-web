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
  akun: { url: string; kunci: string; google: string; emailSiap?: boolean } | null;
}

/** Proyek Supabase Cilukata, dipakai bersama aplikasi iPhone. */
export const AKUN_CILUKATA = {
  url: 'https://mzmnxqntzgkccxsdgkve.supabase.co',
  kunci: 'sb_publishable_0YjkSHB-BVR7ObYOmdPkYg_kQzOXh07',
  // OAuth Client ID Google (publik). Alamat situs harus terdaftar di "Authorized redirect URIs" client ini.
  google: '856882385060-f80ma78cpti2bo2a11g40aho8b1ikq0p.apps.googleusercontent.com',
  // Pengirim email (SMTP Gmail) sudah dipasang. false menyembunyikan daftar dan lupa kata sandi.
  emailSiap: true,
};

/** Pengaturan bawaan. */
export const environment: Environment = {
  nama: 'default',
  produksi: false,
  folderData: 'data/',
  akun: null,
};
