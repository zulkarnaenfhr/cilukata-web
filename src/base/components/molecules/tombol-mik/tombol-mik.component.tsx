// Tombol mikrofon besar untuk soal bicara: ketuk untuk mulai bicara, ketuk lagi untuk selesai.
import { Ikon } from '@base/components/atoms';
import { pesan } from '@base/helper/message/id.message';
import './tombol-mik.component.css';

/** Pilihan tombol mikrofon. */
export interface PropsTombolMik {
  /** Sedang mendengarkan (tombol menjadi "Selesai bicara"). */
  merekam: boolean;
  /** Pelajar sudah pernah bicara di soal ini (tombol menjadi "Ulangi"). */
  sudahBicara: boolean;
  disabled?: boolean;
  onKlik: () => void;
}

/** Tombol mikrofon. Saat merekam diberi penanda berdenyut (mati bila gerakan dikurangi, lewat CSS). */
export function TombolMik({ merekam, sudahBicara, disabled, onKlik }: PropsTombolMik) {
  const teks = pesan(merekam ? 'bicara.selesai' : sudahBicara ? 'bicara.ulangi' : 'bicara.mulai');
  return (
    <button type="button" className="tombol-mik" data-merekam={merekam ? 'ya' : 'tidak'} disabled={disabled} onClick={onKlik}>
      <span className="tombol-mik__ikon"><Ikon nama={merekam ? 'gelombang' : 'mik'} ukuran={24} /></span>
      <span>{teks}</span>
    </button>
  );
}
