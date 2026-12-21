// Navigasi bawah antar bagian utama (Belajar, Profil). Tiap butir adalah tautan `#/rute`, jadi tombol kembali browser
// dan "buka di tab baru" bekerja wajar; butir yang sedang dibuka ditandai `aria-current="page"`.
import { Ikon } from '@base/components/atoms';
import { pesan } from '@base/helper/message/id.message';
import './navigasi-bawah.component.css';

/** Satu butir navigasi. */
export interface ButirNavigasi {
  /** Alamat tujuan, mis. `/peta`. */
  rute: string;
  label: string;
  /** Nama ikon (lihat `daftarIkon()`). */
  ikon: string;
}

/** Pilihan navigasi. */
export interface PropsNavigasiBawah {
  butir: readonly ButirNavigasi[];
  /** Alamat butir yang sedang dibuka. */
  aktif: string;
}

/** Navigasi bawah. */
export function NavigasiBawah({ butir, aktif }: PropsNavigasiBawah) {
  return (
    <nav className="navigasi" aria-label={pesan('nav.menu')}>
      {butir.map((b) => (
        <a key={b.rute} className="navigasi__butir" href={`#${b.rute}`} aria-current={b.rute === aktif ? 'page' : undefined}>
          <Ikon nama={b.ikon} ukuran={24} />
          <span>{b.label}</span>
        </a>
      ))}
    </nav>
  );
}
