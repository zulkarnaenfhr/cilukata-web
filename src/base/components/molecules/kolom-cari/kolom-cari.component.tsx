// Kotak pencarian dengan tombol hapus. Dipakai kedua kamus.
import { Ikon } from '@base/components/atoms';
import { pesan } from '@base/helper/message/id.message';
import './kolom-cari.component.css';

/** Pilihan kotak pencarian. */
export interface PropsKolomCari {
  nilai: string;
  /** Contoh isian di kotak kosong. */
  contoh: string;
  onUbah: (nilai: string) => void;
}

/** Kotak pencarian. */
export function KolomCari({ nilai, contoh, onUbah }: PropsKolomCari) {
  return (
    <div className="kolom-cari" role="search">
      <Ikon nama="cari" ukuran={20} />
      <input
        className="kolom-cari__isian" type="search" value={nilai} placeholder={contoh} aria-label={pesan('kamus.cari')}
        autoCapitalize="none" autoCorrect="off" autoComplete="off" spellCheck={false} enterKeyHint="search"
        onChange={(e) => onUbah(e.target.value)}
      />
      {nilai ? (
        <button type="button" className="kolom-cari__hapus" aria-label={pesan('kamus.hapus')} onClick={() => onUbah('')}>
          <Ikon nama="silang" ukuran={18} />
        </button>
      ) : null}
    </div>
  );
}
