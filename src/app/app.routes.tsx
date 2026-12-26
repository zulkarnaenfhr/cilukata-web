// Daftar rute aplikasi. Rute yang tidak ada menampilkan halaman "tidak ketemu" (lihat `router.tsx`).
import { KartuPage } from '@main/kartu-hafalan/kartu/kartu.page';
import { DaftarSimakPage } from '@main/menyimak/daftar/daftar.page';
import { SimakPage } from '@main/menyimak/simak/simak.page';
import { NontonPage, TontonPage } from '@main/nonton/nonton.page';
import { HubPanggilanPage } from '@main/panggilan/hub/hub.page';
import { LayarPanggilanPage } from '@main/panggilan/layar/layar.page';
import { BukuPage } from '@main/buku-kesalahan/buku/buku.page';
import { UjianPage } from '@main/ujian/ujian/ujian.page';
import { TesPenempatanPage } from '@main/tes-penempatan/tes/tes.page';
import { UlanganPage } from '@main/ulangan-kosakata/ulangan/ulangan.page';
import { CariPage } from '@main/kamus/cari/cari.page';
import { HurufPage } from '@main/kamus/huruf/huruf.page';
import { KataPage } from '@main/kamus/kata/kata.page';
import { DaftarTulisPage } from '@main/menulis/daftar/daftar.page';
import { TulisHurufPage } from '@main/menulis/huruf/huruf.page';
import { LatihanPage } from '@main/menulis/latihan/latihan.page';
import { NadaPage } from '@main/nada/nada.page';
import { PanduanUnitPage } from '@main/belajar/panduan-unit/panduan-unit.page';
import { PelajaranPage } from '@main/belajar/pelajaran/pelajaran.page';
import { PetaPage } from '@main/belajar/peta/peta.page';
import { ProfilPage } from '@main/profil/profil/profil.page';
import type { Rute } from './router';

/** Alamat bawaan aplikasi. */
export const RUTE_BAWAAN = '/peta';

/** Daftar rute: peta belajar (Beranda), video call, kamus, menulis, profil, panduan unit, dan pelajaran. */
export const RUTE_APLIKASI: readonly Rute[] = [
  { pola: '/peta', tampil: () => <PetaPage /> },
  { pola: '/peta/:bagian', tampil: (param) => <PetaPage bagian={param.bagian ?? ''} /> },
  { pola: '/unit/:unit', tampil: (param) => <PetaPage unit={param.unit ?? ''} /> },
  { pola: '/panggilan', tampil: () => <HubPanggilanPage /> },
  // Tautan percobaan yang dibagikan: bagi yang sudah masuk, langsung ke daftar telepon.
  { pola: '/coba', tampil: () => <HubPanggilanPage /> },
  { pola: '/panggilan/:tokoh/:topik', tampil: (param) => <LayarPanggilanPage tokoh={param.tokoh ?? ''} topik={param.topik ?? ''} /> },
  { pola: '/panggilan/:tokoh/:topik/:babak', tampil: (param) => <LayarPanggilanPage tokoh={param.tokoh ?? ''} topik={param.topik ?? ''} babak={param.babak ?? ''} /> },
  { pola: '/nonton', tampil: () => <NontonPage /> },
  { pola: '/nonton/:nomor', tampil: (param) => <TontonPage nomor={param.nomor ?? ''} /> },
  { pola: '/kamus', tampil: () => <CariPage /> },
  { pola: '/kamus/kata/:kata/:id', tampil: (param) => <KataPage kata={param.kata ?? ''} id={param.id ?? ''} /> },
  { pola: '/kamus/huruf/:ch', tampil: (param) => <HurufPage ch={param.ch ?? ''} /> },
  { pola: '/buku', tampil: () => <BukuPage /> },
  { pola: '/ujian/:unit', tampil: (param) => <UjianPage unitId={param.unit ?? ''} /> },
  { pola: '/tes-penempatan', tampil: () => <TesPenempatanPage /> },
  { pola: '/ulangan', tampil: () => <UlanganPage /> },
  { pola: '/kartu', tampil: () => <KartuPage /> },
  { pola: '/nada', tampil: () => <NadaPage /> },
  { pola: '/menyimak', tampil: () => <DaftarSimakPage /> },
  { pola: '/menyimak/:id', tampil: (param) => <SimakPage id={param.id ?? ''} /> },
  { pola: '/menulis', tampil: () => <DaftarTulisPage /> },
  { pola: '/menulis/huruf/:ch', tampil: (param) => <TulisHurufPage ch={param.ch ?? ''} /> },
  { pola: '/menulis/latihan/:huruf', tampil: (param) => <LatihanPage huruf={param.huruf ?? ''} /> },
  { pola: '/profil', tampil: () => <ProfilPage /> },
  { pola: '/pelajaran/:id', tampil: (param) => <PelajaranPage lessonId={param.id ?? ''} /> },
  { pola: '/panduan/:unit', tampil: (param) => <PanduanUnitPage unitId={param.unit ?? ''} /> },
];
