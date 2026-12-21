// Nama tingkat pelajar menurut jumlah pelajaran yang sudah selesai. Batasnya sama dengan `levelName` di ProfileView iOS.
import type { AppLanguage } from '@base/entity/app-language.model';
import type { KunciPesan } from '@base/helper/message/id.message';

/** Kunci teks tingkat ("Pemula 入门", "Dasar · Elementary", ...). Jepang memakai batas yang sama dengan Mandarin. untuk bahasa dan jumlah pelajaran selesai. */
export function kunciTingkat(bahasa: AppLanguage, selesai: number): KunciPesan {
  const [pemula, dasar, menengah] = bahasa === 'english' ? [11, 100, 220] : [13, 120, 260];
  const nama = selesai < pemula ? 'pemula' : selesai < dasar ? 'dasar' : selesai < menengah ? 'menengah' : 'mahir';
  return `tingkat.${bahasa}.${nama}`;
}

/** Tingkat materi yang masih beta: ditulis AI dan belum dicek penutur asli. */
export const tingkatBeta = (tingkat?: string): boolean => tingkat === 'N2' || tingkat === 'N1';
