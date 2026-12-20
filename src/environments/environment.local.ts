// Pengaturan lingkungan "local". Dipilih lewat mode Vite: `vite --mode local` atau `vite build --mode local`.
import type { Environment } from './environment';

/** Pengaturan lingkungan "local". */
export const environment: Environment = {
  nama: 'local',
  produksi: false,
  folderData: 'data/',
};
