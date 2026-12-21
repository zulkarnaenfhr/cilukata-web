// Tata letak bertab: isi halaman di atas dan navigasi bawah (Belajar, Video Call, Kamus, Menulis, Profil) di bawahnya. Dipakai halaman yang
// merupakan bagian utama aplikasi; halaman pelajaran dan panduan tidak memakainya supaya layarnya penuh.
// Tinggi isi dibagikan lewat variabel `--tinggi-isi` supaya halaman yang setinggi layar (peta) tidak menimpa navigasi.
import { NavigasiBawah } from '@base/components/organisms';
import { languageInfo, type AppLanguage } from '@base/entity/app-language.model';
import { pesan } from '@base/helper/message/id.message';
import type { ReactNode } from 'react';
import './tata-letak-bertab.component.css';

/** Bagian utama yang bisa dibuka lewat navigasi bawah. */
export type BagianUtama = 'belajar' | 'panggilan' | 'kamus' | 'menulis' | 'profil';

/** Pilihan tata letak. */
export interface PropsTataLetakBertab {
  /** Bagian yang sedang dibuka. */
  aktif: BagianUtama;
  /** Bahasa yang dipelajari: tab yang belum ada untuk bahasa itu disembunyikan. */
  bahasa?: AppLanguage;
  children: ReactNode;
}

/** Tata letak bertab. */
export function TataLetakBertab({ aktif, bahasa = 'mandarin', children }: PropsTataLetakBertab) {
  const semua = [
    { id: 'belajar', rute: '/peta', label: pesan('nav.belajar'), ikon: 'peta' },
    { id: 'panggilan', rute: '/panggilan', label: pesan('nav.panggilan'), ikon: 'video' },
    { id: 'kamus', rute: '/kamus', label: pesan('nav.kamus'), ikon: 'kamus' },
    { id: 'menulis', rute: '/menulis', label: pesan('nav.menulis'), ikon: 'pensil' },
    { id: 'profil', rute: '/profil', label: pesan('nav.profil'), ikon: 'orang' },
  ];
  const tanpa: readonly string[] = languageInfo(bahasa).tanpaTab;
  const butir = semua.filter((b) => !tanpa.includes(b.id));
  return (
    <div className="bertab">
      <div className="bertab__isi">{children}</div>
      <NavigasiBawah butir={butir} aktif={butir.find((b) => b.id === aktif)?.rute ?? ''} />
    </div>
  );
}
