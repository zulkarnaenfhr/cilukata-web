// Baris atas layar pelajaran: tombol tutup dan batang kemajuan.
import { BatangKemajuan, Ikon } from '@base/components/atoms';
import { pesan } from '@base/helper/message/id.message';
import './kepala-pelajaran.component.css';

/** Kepala pelajaran. `nilai` antara 0 dan 1. */
export function KepalaPelajaran({ nilai, onTutup }: { nilai: number; onTutup: () => void }) {
  return (
    <div className="pel__atas">
      <button type="button" className="pel__tutup" aria-label={pesan('pelajaran.tutup')} onClick={onTutup}><Ikon nama="silang" ukuran={20} /></button>
      <BatangKemajuan nilai={nilai} />
    </div>
  );
}
