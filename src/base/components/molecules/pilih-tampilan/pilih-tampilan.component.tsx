// Dua tombol bahasa TAMPILAN aplikasi (bukan bahasa yang dipelajari). Nama tiap bahasa ditulis dalam bahasanya sendiri
// supaya tetap ditemukan oleh orang yang belum bisa membaca tampilan sekarang.
import { pesan } from '@base/helper/message/id.message';
import { SEMUA_BAHASA_TAMPILAN, type BahasaTampilan } from '@base/helper/message/tampilan.message';
import './pilih-tampilan.component.css';

const NAMA: Record<BahasaTampilan, string> = { id: 'Bahasa Indonesia', en: 'English' };

/** Pilihan tombol. */
export interface PropsPilihTampilan {
  bahasa: BahasaTampilan;
  onPilih: (bahasa: BahasaTampilan) => void;
}

/** Grup tombol; `aria-pressed` menandai bahasa yang dipakai. */
export function PilihTampilan({ bahasa, onPilih }: PropsPilihTampilan) {
  return (
    <div className="pilih-tampilan" role="group" aria-label={pesan('tampilan.judul')}>
      {SEMUA_BAHASA_TAMPILAN.map((b) => (
        <button key={b} type="button" lang={b} aria-pressed={bahasa === b} onClick={() => onPilih(b)}>{NAMA[b]}</button>
      ))}
    </div>
  );
}
