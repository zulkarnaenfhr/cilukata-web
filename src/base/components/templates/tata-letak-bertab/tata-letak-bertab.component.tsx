// Tata letak bertab: isi halaman di atas dan navigasi bawah (Belajar, Video Call, Kamus, Menulis, Profil) di bawahnya. Dipakai halaman yang
// merupakan bagian utama aplikasi; halaman pelajaran dan panduan tidak memakainya supaya layarnya penuh.
// Tinggi isi dibagikan lewat variabel `--tinggi-isi` supaya halaman yang setinggi layar (peta) tidak menimpa navigasi.
import { NavigasiBawah } from '@base/components/organisms';
import { pesan } from '@base/helper/message/id.message';
import type { ReactNode } from 'react';
import './tata-letak-bertab.component.css';

/** Bagian utama yang bisa dibuka lewat navigasi bawah. */
export type BagianUtama = 'belajar' | 'panggilan' | 'kamus' | 'menulis' | 'profil';

/** Pilihan tata letak. */
export interface PropsTataLetakBertab {
  /** Bagian yang sedang dibuka. */
  aktif: BagianUtama;
  /** Kursus Inggris tidak punya latihan menulis Hanzi (sama dengan iOS). */
  tanpaMenulis?: boolean;
  children: ReactNode;
}

/** Tata letak bertab. */
export function TataLetakBertab({ aktif, tanpaMenulis, children }: PropsTataLetakBertab) {
  const butir = [
    { id: 'belajar', rute: '/peta', label: pesan('nav.belajar'), ikon: 'peta' },
    { id: 'panggilan', rute: '/panggilan', label: pesan('nav.panggilan'), ikon: 'video' },
    { id: 'kamus', rute: '/kamus', label: pesan('nav.kamus'), ikon: 'kamus' },
    ...(tanpaMenulis ? [] : [{ id: 'menulis', rute: '/menulis', label: pesan('nav.menulis'), ikon: 'pensil' }]),
    { id: 'profil', rute: '/profil', label: pesan('nav.profil'), ikon: 'orang' },
  ];
  return (
    <div className="bertab">
      <div className="bertab__isi">{children}</div>
      <NavigasiBawah butir={butir} aktif={butir.find((b) => b.id === aktif)?.rute ?? ''} />
    </div>
  );
}
