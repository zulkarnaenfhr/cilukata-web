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
}

/** Pengaturan bawaan. */
export const environment: Environment = {
  nama: 'default',
  produksi: false,
  folderData: 'data/',
};
