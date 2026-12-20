// Pengaturan lingkungan "dev". Dipilih lewat mode Vite: `vite --mode dev` atau `vite build --mode dev`.
import type { Environment } from './environment';

/** Pengaturan lingkungan "dev". */
export const environment: Environment = {
  nama: 'dev',
  produksi: false,
  folderData: 'data/',
};
