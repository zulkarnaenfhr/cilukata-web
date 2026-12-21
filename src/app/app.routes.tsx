// Daftar rute aplikasi. Rute yang tidak ada menampilkan halaman "tidak ketemu" (lihat `router.tsx`).
import { PanduanUnitPage } from '@main/belajar/panduan-unit/panduan-unit.page';
import { PelajaranPage } from '@main/belajar/pelajaran/pelajaran.page';
import { PetaPage } from '@main/belajar/peta/peta.page';
import { ProfilPage } from '@main/profil/profil/profil.page';
import type { Rute } from './router';

/** Alamat bawaan aplikasi. */
export const RUTE_BAWAAN = '/peta';

/** Daftar rute: peta belajar (Beranda), profil, panduan unit, dan pelajaran. */
export const RUTE_APLIKASI: readonly Rute[] = [
  { pola: '/peta', tampil: () => <PetaPage /> },
  { pola: '/profil', tampil: () => <ProfilPage /> },
  { pola: '/pelajaran/:id', tampil: (param) => <PelajaranPage lessonId={param.id ?? ''} /> },
  { pola: '/panduan/:unit', tampil: (param) => <PanduanUnitPage unitId={param.unit ?? ''} /> },
];
