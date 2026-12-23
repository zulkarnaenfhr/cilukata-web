// Pengaturan lingkungan "dev". Dipilih lewat mode Vite: `vite --mode dev` atau `vite build --mode dev`.
import { AKUN_CILUKATA, type Environment } from './environment';

/** Pengaturan lingkungan "dev". */
export const environment: Environment = {
  nama: 'dev',
  produksi: false,
  folderData: 'data/',
  akun: AKUN_CILUKATA,
};
