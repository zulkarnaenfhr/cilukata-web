// Sakelar berbentuk tombol (mis. tampil/sembunyi pinyin dan arti di percakapan). `aria-pressed` menandai keadaannya.
import { Ikon } from '@base/components/atoms';
import './sakelar.component.css';

/** Sakelar dengan ikon mata terbuka (menyala) atau tertutup (mati). */
export function Sakelar({ nama, aktif, onUbah }: { nama: string; aktif: boolean; onUbah: () => void }) {
  return (
    <button type="button" className="alih" aria-pressed={aktif} onClick={onUbah}>
      <Ikon nama={aktif ? 'mata' : 'mataMati'} ukuran={18} />
      {nama}
    </button>
  );
}
