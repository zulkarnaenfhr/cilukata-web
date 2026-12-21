// Daftar rute aplikasi. Rute yang tidak ada menampilkan halaman "tidak ketemu" (lihat `router.tsx`).
import { CariPage } from '@main/kamus/cari/cari.page';
import { HurufPage } from '@main/kamus/huruf/huruf.page';
import { KataPage } from '@main/kamus/kata/kata.page';
import { PanduanUnitPage } from '@main/belajar/panduan-unit/panduan-unit.page';
import { PelajaranPage } from '@main/belajar/pelajaran/pelajaran.page';
import { PetaPage } from '@main/belajar/peta/peta.page';
import { ProfilPage } from '@main/profil/profil/profil.page';
import type { Rute } from './router';

/** Alamat bawaan aplikasi. */
export const RUTE_BAWAAN = '/peta';

/** Daftar rute: peta belajar (Beranda), kamus, profil, panduan unit, dan pelajaran. */
export const RUTE_APLIKASI: readonly Rute[] = [
  { pola: '/peta', tampil: () => <PetaPage /> },
  { pola: '/kamus', tampil: () => <CariPage /> },
  { pola: '/kamus/kata/:kata/:id', tampil: (param) => <KataPage kata={param.kata ?? ''} id={param.id ?? ''} /> },
  { pola: '/kamus/huruf/:ch', tampil: (param) => <HurufPage ch={param.ch ?? ''} /> },
  { pola: '/profil', tampil: () => <ProfilPage /> },
  { pola: '/pelajaran/:id', tampil: (param) => <PelajaranPage lessonId={param.id ?? ''} /> },
  { pola: '/panduan/:unit', tampil: (param) => <PanduanUnitPage unitId={param.unit ?? ''} /> },
];
