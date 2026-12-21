// Kartu "Nama di pelajaran": menjelaskan nama tokoh utama yang menggantikan Andi, dan (kursus Mandarin) isian nama Mandarin
// dengan pratinjau pinyin. Khusus halaman Profil.
import { Ikon, Kartu } from '@base/components/atoms';
import type { AppLanguage } from '@base/entity/app-language.model';
import { bersihkanNamaMandarin, isOriginalName, type LearnerName } from '@base/entity/learner-name.model';
import { pesan } from '@base/helper/message/id.message';
import { useState } from 'react';

/** Pilihan kartu. */
export interface PropsKartuNama {
  bahasa: AppLanguage;
  /** Nama pelajar (Latin) yang tersimpan; dipakai untuk contoh kalimat. */
  nama: LearnerName;
  /** Nama Mandarin yang tersimpan. */
  namaMandarin: string;
  /** Mengubah Hanzi menjadi pinyin ber-nada (dari tabel pinyin). */
  pinyinDari: (hanzi: string) => string;
  onSimpanMandarin: (hanzi: string) => void;
}

/** Kartu nama pelajaran. Isian Mandarin hanya menerima Hanzi (paling banyak 6). */
export function KartuNama({ bahasa, nama, namaMandarin, pinyinDari, onSimpanMandarin }: PropsKartuNama) {
  const [isian, setIsian] = useState(namaMandarin);
  const asli = isOriginalName(nama);

  if (bahasa !== 'mandarin') {
    return (
      <Kartu kelas="kartu-nama">
        <p className="kartu-nama__judul">{pesan('profil.nama.judul')}</p>
        <p className="teks-kedua">{pesan(`profil.nama.${bahasa === 'japanese' ? 'jepang' : 'inggris'}.${asli ? 'asli' : 'diganti'}`, { nama: nama.id })}</p>
      </Kartu>
    );
  }

  const berubah = isian !== namaMandarin;
  /** Menyimpan nama Mandarin yang sudah disaring (isian ikut disaring). */
  const simpan = (): void => {
    const bersih = bersihkanNamaMandarin(isian);
    setIsian(bersih);
    onSimpanMandarin(bersih);
  };
  return (
    <Kartu kelas="kartu-nama">
      <p className="kartu-nama__judul">{pesan('profil.nama.judul')}</p>
      <p className="teks-kedua">{pesan(asli ? 'profil.nama.mandarin.asli' : 'profil.nama.mandarin.diganti')}</p>
      <div className="kartu-nama__baris">
        <input
          className="profil__isian hanzi" lang="zh-CN" aria-label={pesan('profil.nama.mandarin.label')} placeholder={pesan('profil.nama.mandarin.contoh')}
          value={isian} onChange={(e) => setIsian(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); simpan(); } }}
        />
        {berubah ? <button type="button" className="profil__ikon-tombol" aria-label={pesan('profil.nama.mandarin.simpan')} onClick={simpan}><Ikon nama="periksa" ukuran={24} /></button> : null}
      </div>
      {berubah && isian !== '' ? <p className="kartu-nama__pinyin">{pesan('profil.nama.mandarin.pinyin', { pinyin: pinyinDari(bersihkanNamaMandarin(isian)) })}</p> : null}
      {!asli ? (
        <p className="kartu-nama__sapa">
          <span className="hanzi">{pesan('profil.nama.mandarin.sapa', { hanzi: nama.hz })}</span>{' '}
          <span className="kartu-nama__pinyin">{pesan('profil.nama.mandarin.sapaPinyin', { pinyin: nama.py })}</span>
        </p>
      ) : null}
      <p className="teks-kedua">{pesan('profil.nama.mandarin.catatan')}</p>
    </Kartu>
  );
}
