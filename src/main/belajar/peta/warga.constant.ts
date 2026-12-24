// Tuan rumah tiap tingkat: hewan, latar, dan nama tempatnya. Urutannya mengikuti urutan bagian (sama untuk semua bahasa).
import type { NamaLatar, NamaTokoh } from '@base/components/atoms';
import type { KunciPesan } from '@base/helper/message/id.message';

export interface TuanRumah { tokoh: NamaTokoh; latar: NamaLatar; warna: string; tempat: KunciPesan }

export const TUAN_RUMAH: readonly TuanRumah[] = [
  { tokoh: 'kura', latar: 'kelas', warna: '#D3E3D4', tempat: 'desa.tempat.kura' },
  { tokoh: 'kucing', latar: 'kedai', warna: '#F1DCC6', tempat: 'desa.tempat.kucing' },
  { tokoh: 'monyet', latar: 'kota', warna: '#F6E3C2', tempat: 'desa.tempat.monyet' },
  { tokoh: 'kelinci', latar: 'taman', warna: '#F0D6CD', tempat: 'desa.tempat.kelinci' },
  { tokoh: 'beruang', latar: 'kebun', warna: '#D5E2EC', tempat: 'desa.tempat.beruang' },
  { tokoh: 'katak', latar: 'bioskop', warna: '#DCD7EA', tempat: 'desa.tempat.katak' },
];
