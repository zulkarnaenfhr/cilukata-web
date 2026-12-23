// Pengaturan lingkungan "prod". Dipilih lewat mode Vite: `vite --mode prod` atau `vite build --mode prod`.
import type { Environment } from './environment';

/** Pengaturan lingkungan "prod". */
export const environment: Environment = {
  nama: 'prod',
  produksi: true,
  folderData: 'data/',
  // Wajib masuk dimatikan sampai login Google dan pengiriman email kode disetel di Supabase (lihat README). Untuk menyalakan: isi dengan
  // `AKUN_CILUKATA` dari './environment'.
  akun: null,
};
