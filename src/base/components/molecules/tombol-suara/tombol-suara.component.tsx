// Tombol pengeras suara yang membaca teks dengan keras (dari ketukan pengguna, supaya diizinkan browser).
import { Ikon } from '@base/components/atoms';
import type { SpeechPort } from '@base/entity/speech-port.model';
import { pesan } from '@base/helper/message/id.message';
import './tombol-suara.component.css';

/** Pilihan tombol suara. */
export interface PropsTombolSuara {
  speech: SpeechPort;
  /** Teks yang dibacakan. */
  teks: string;
  /** Sisi tombol dalam px (minimal 44). */
  ukuran?: number;
  /** Kecepatan lambat. */
  pelan?: boolean;
  /** Kode bahasa untuk suara ("zh-CN" atau "en-US"); bila kosong ditentukan dari teksnya. */
  bahasa?: string;
  /** Dipanggil tepat sebelum suara dibunyikan (mis. mematikan mikrofon dulu). */
  sebelum?: () => void;
  /** Dipanggil saat bacaannya selesai. */
  selesai?: () => void;
}

/** Tombol pengeras suara. */
export function TombolSuara({ speech, teks, ukuran, pelan, bahasa, sebelum, selesai }: PropsTombolSuara) {
  const sisi = Math.max(44, ukuran ?? 64);
  return (
    <button
      type="button" className="tombol-suara" aria-label={pesan(pelan ? 'suara.putarPelan' : 'suara.putar')}
      style={{ width: `${sisi}px`, height: `${sisi}px` }}
      onClick={() => { sebelum?.(); speech.speak(teks, { pelan, bahasa, selesai }); }}
    >
      <Ikon nama={pelan ? 'kura' : 'speaker'} ukuran={Math.round(sisi * 0.42)} />
      {/* Tombol pelan cukup besar diberi keterangan tertulis, karena ikon kura-kura kecil kurang jelas. */}
      {pelan && sisi >= 56 ? <span className="tombol-suara__teks" aria-hidden="true">{pesan('suara.pelan')}</span> : null}
    </button>
  );
}
