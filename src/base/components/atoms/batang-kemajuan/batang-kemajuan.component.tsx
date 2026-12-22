// Batang kemajuan: nilai 0..1, dipotong bila di luar itu, dan dibacakan sebagai persen oleh pembaca layar.
import { pesan } from '@base/helper/message/id.message';
import './batang-kemajuan.component.css';

/** Pilihan batang kemajuan. */
export interface PropsBatang {
  /** Nilai antara 0 dan 1. */
  nilai: number;
  warna?: 'benar' | 'aksi';
  /** Nama untuk pembaca layar. */
  label?: string;
}

/** Batang kemajuan. Isinya minimal 4% supaya selalu terlihat. */
export function BatangKemajuan({ nilai, warna = 'benar', label = pesan('umum.kemajuan') }: PropsBatang) {
  const persen = Math.round(Math.min(1, Math.max(0, nilai)) * 100);
  return (
    <div className={`batang batang--${warna}`} role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={persen} aria-valuetext={pesan('umum.persen', { n: persen })}>
      <div className="batang__isi" style={{ width: `${Math.max(persen, 4)}%` }} />
    </div>
  );
}
