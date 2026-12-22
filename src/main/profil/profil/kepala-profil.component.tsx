// Kepala Profil: lingkaran inisial, nama pelajar yang bisa diubah, dan tingkat. Khusus halaman Profil.
import { Ikon } from '@base/components/atoms';
import { DEFAULT_NAME } from '@base/entity/learner-name.model';
import { pesan } from '@base/helper/message/id.message';
import { useRef, useState, type KeyboardEvent } from 'react';

/** Pilihan kepala. */
export interface PropsKepalaProfil {
  nama: string;
  /** Teks tingkat, mis. "Pelajar Mandarin · Pemula 入门". */
  tingkat: string;
  onSimpan: (nama: string) => void;
}

/** Paling banyak huruf pada nama pelajar. */
const MAKS_NAMA = 30;

/** Kepala profil dengan penyuntingan nama (Enter menyimpan, Esc membatalkan). */
export function KepalaProfil({ nama, tingkat, onSimpan }: PropsKepalaProfil) {
  const [mengubah, setMengubah] = useState(false);
  // Nama bawaan ("Pelajar") ditampilkan dalam bahasa tampilan, tetapi yang tersimpan tetap nama bawaannya.
  const tampil = nama === DEFAULT_NAME ? pesan('profil.namaBawaan') : nama;
  const [isian, setIsian] = useState(tampil);
  const tombolUbah = useRef<HTMLButtonElement>(null);

  /** Menyimpan bila tidak kosong, lalu kembali ke tampilan biasa dan fokus ke tombol ubah. */
  const simpan = (): void => {
    const bersih = isian.trim();
    if (bersih !== '') onSimpan(bersih === pesan('profil.namaBawaan') ? DEFAULT_NAME : bersih);
    setMengubah(false);
    setTimeout(() => tombolUbah.current?.focus(), 0);
  };

  const tekan = (e: KeyboardEvent): void => {
    if (e.key === 'Enter') { e.preventDefault(); simpan(); }
    if (e.key === 'Escape') { setMengubah(false); setTimeout(() => tombolUbah.current?.focus(), 0); }
  };

  return (
    <div className="profil__kepala">
      <span className="profil__avatar" aria-hidden="true">{tampil.trim().slice(0, 1).toUpperCase()}</span>
      <div className="profil__identitas">
        {mengubah ? (
          <div className="profil__ubah">
            <input
              className="profil__isian" aria-label={pesan('profil.namaKamu')} placeholder={pesan('profil.namaKamu')} value={isian} maxLength={MAKS_NAMA}
              autoFocus onChange={(e) => setIsian(e.target.value)} onKeyDown={tekan}
            />
            <button type="button" className="profil__ikon-tombol" aria-label={pesan('profil.simpanNama')} onClick={simpan}><Ikon nama="periksa" ukuran={24} /></button>
          </div>
        ) : (
          <div className="profil__ubah">
            <p className="judul profil__nama">{tampil}</p>
            <button ref={tombolUbah} type="button" className="profil__ikon-tombol" aria-label={pesan('profil.ubahNama')} onClick={() => { setIsian(tampil); setMengubah(true); }}><Ikon nama="pensil" ukuran={20} /></button>
          </div>
        )}
        <p className="teks-kedua profil__tingkat">{tingkat}</p>
      </div>
    </div>
  );
}
