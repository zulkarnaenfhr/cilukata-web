// Baris atas layar pelajaran: tombol tutup dan batang kemajuan. Pemanasan memakai judul kecil dan tombol "Lewati"
// (tanpa konfirmasi) sebagai ganti tombol tutup.
import { BatangKemajuan, Ikon } from '@base/components/atoms';
import { pesan } from '@base/helper/message/id.message';
import './kepala-pelajaran.component.css';

/** Kepala pelajaran. `nilai` antara 0 dan 1. */
export function KepalaPelajaran({ nilai, langkah, onTutup, onLewati }: { nilai: number; langkah: { ke: number; dari: number }; onTutup: () => void; onLewati?: () => void }) {
  if (onLewati) {
    return (
      <div className="pel__pemanasan">
        <p className="pel__judul pil">{pesan('pemanasan.judul')}</p>
        <div className="pel__atas">
          <BatangKemajuan nilai={nilai} />
          <button type="button" className="pel__lewati pil" aria-label={pesan('pemanasan.lewati.aria')} onClick={onLewati}>{pesan('pemanasan.lewati')}</button>
        </div>
      </div>
    );
  }
  return (
    <div className="pel__atas">
      <button type="button" className="pel__tutup bulat" aria-label={pesan('pelajaran.tutup')} onClick={onTutup}><Ikon nama="silang" ukuran={20} /></button>
      <BatangKemajuan nilai={nilai} />
      <span className="pil">{pesan('pelajaran.langkah', langkah)}</span>
    </div>
  );
}
