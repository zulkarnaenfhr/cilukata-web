// Kotak angka statistik di Profil (hari beruntun, total XP, pelajaran selesai): ikon, angka besar, dan nama.
import { Ikon, Kartu } from '@base/components/atoms';
import './kotak-angka.component.css';

/** Pilihan kotak. */
export interface PropsKotakAngka {
  /** Nama ikon (lihat `daftarIkon()`). */
  ikon: string;
  /** Angka yang sudah diformat. */
  nilai: string;
  label: string;
}

/** Kotak angka. Pembaca layar membaca "label: nilai" sebagai satu kelompok. */
export function KotakAngka({ ikon, nilai, label }: PropsKotakAngka) {
  return (
    <Kartu kelas="kotak-angka" role="group" aria-label={`${label}: ${nilai}`}>
      <span className="kotak-angka__ikon" aria-hidden="true"><Ikon nama={ikon} ukuran={22} /></span>
      <span className="kotak-angka__teks" aria-hidden="true">
        <span className="kotak-angka__nilai">{nilai}</span>
        <span className="kotak-angka__label">{label}</span>
      </span>
    </Kartu>
  );
}
