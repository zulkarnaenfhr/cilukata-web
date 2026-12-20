// Pengaturan lingkungan "local". Dipakai oleh `npm run dev` (mode development Vite).
import type { Environment } from './environment';

/** Pengaturan lingkungan "local". */
export const environment: Environment = {
  nama: 'local',
  produksi: false,
  folderData: 'data/',
};
