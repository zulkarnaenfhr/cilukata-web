// Pengaturan lingkungan "local". Dipakai oleh `npm run dev` (mode development Vite).
import { AKUN_CILUKATA, type Environment } from './environment';

/** Pengaturan lingkungan "local". */
export const environment: Environment = {
  nama: 'local',
  produksi: false,
  folderData: 'data/',
  akun: AKUN_CILUKATA,
};
