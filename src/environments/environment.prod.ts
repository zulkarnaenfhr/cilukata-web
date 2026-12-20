// Pengaturan lingkungan "prod". Dipilih lewat mode Vite: `vite --mode prod` atau `vite build --mode prod`.
import type { Environment } from './environment';

/** Pengaturan lingkungan "prod". */
export const environment: Environment = {
  nama: 'prod',
  produksi: true,
  folderData: 'data/',
};
