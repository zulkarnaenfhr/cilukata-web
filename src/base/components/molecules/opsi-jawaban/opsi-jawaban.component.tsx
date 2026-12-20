// Satu opsi jawaban berbentuk tombol: dipakai pilihan ganda, ubin susun kalimat, dan kotak pasangkan.
// Keadaan (normal, terpilih, benar, salah, nonaktif, hantu) diatur lewat atribut `data-keadaan` untuk CSS.
import { Ikon, SrSaja } from '@base/components/atoms';
import './opsi-jawaban.component.css';

/** Keadaan tampilan opsi. */
export type KeadaanOpsi = 'normal' | 'terpilih' | 'benar' | 'salah' | 'nonaktif' | 'hantu';

/** Pilihan opsi jawaban. */
export interface PropsOpsi {
  teks: string;
  /** Pinyin atau cara baca di bawah teks. */
  sub?: string;
  keadaan: KeadaanOpsi;
  /** Kelas tambahan pada tombol (mis. `opsi--tinggi`, `ubin hanzi`). */
  kelas?: string;
  /** Kelas tambahan pada teks (mis. `opsi__hz hanzi`). */
  kelasTeks?: string;
  /**
   * Tanda di sudut: 'kosong' (tempat tanda, belum terisi), 'periksa' (centang), 'silang', atau tidak ada sama sekali.
   * Benar dan salah tidak hanya dibedakan oleh warna: ada tanda dan teks untuk pembaca layar.
   */
  tanda?: 'kosong' | 'periksa' | 'silang';
  /** Teks khusus pembaca layar sesudah isi ("Benar" atau "Salah"). */
  srTeks?: string;
  /** Nilai `aria-pressed`; tidak dipasang bila kosong. */
  ditekan?: boolean;
  /** Nama untuk pembaca layar bila berbeda dari isi. */
  label?: string;
  disabled?: boolean;
  /** Disembunyikan dari pembaca layar (ubin hantu di bank susunan). */
  tersembunyi?: boolean;
  onKlik?: () => void;
}

/** Opsi jawaban. */
export function OpsiJawaban({ teks, sub, keadaan, kelas, kelasTeks, tanda, srTeks, ditekan, label, disabled, tersembunyi, onKlik }: PropsOpsi) {
  return (
    <button
      type="button" className={`opsi${kelas ? ` ${kelas}` : ''}`} data-keadaan={keadaan}
      aria-pressed={ditekan} aria-label={label} aria-hidden={tersembunyi ? 'true' : undefined} disabled={disabled} onClick={onKlik}
    >
      <span className={`opsi__teks${kelasTeks ? ` ${kelasTeks}` : ''}`}>{teks}</span>
      {sub ? <span className="opsi__sub">{sub}</span> : null}
      {tanda ? (
        <span className="opsi__tanda" aria-hidden="true">
          {tanda === 'periksa' ? <Ikon nama="periksa" ukuran={14} /> : tanda === 'silang' ? <Ikon nama="silang" ukuran={14} /> : null}
        </span>
      ) : null}
      {srTeks ? <SrSaja>{srTeks}</SrSaja> : null}
    </button>
  );
}
