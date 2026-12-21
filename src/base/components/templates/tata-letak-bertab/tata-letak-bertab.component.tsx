// Tata letak bertab: isi halaman di atas dan navigasi bawah (Belajar, Profil) di bawahnya. Dipakai halaman yang
// merupakan bagian utama aplikasi; halaman pelajaran dan panduan tidak memakainya supaya layarnya penuh.
// Tinggi isi dibagikan lewat variabel `--tinggi-isi` supaya halaman yang setinggi layar (peta) tidak menimpa navigasi.
import { NavigasiBawah } from '@base/components/organisms';
import { pesan } from '@base/helper/message/id.message';
import type { ReactNode } from 'react';
import './tata-letak-bertab.component.css';

/** Bagian utama yang bisa dibuka lewat navigasi bawah. */
export type BagianUtama = 'belajar' | 'profil';

/** Pilihan tata letak. */
export interface PropsTataLetakBertab {
  /** Bagian yang sedang dibuka. */
  aktif: BagianUtama;
  children: ReactNode;
}

/** Tata letak bertab. */
export function TataLetakBertab({ aktif, children }: PropsTataLetakBertab) {
  const butir = [
    { rute: '/peta', label: pesan('nav.belajar'), ikon: 'peta' },
    { rute: '/profil', label: pesan('nav.profil'), ikon: 'orang' },
  ];
  return (
    <div className="bertab">
      <div className="bertab__isi">{children}</div>
      <NavigasiBawah butir={butir} aktif={aktif === 'belajar' ? '/peta' : '/profil'} />
    </div>
  );
}
