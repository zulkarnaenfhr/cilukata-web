// Penanda "memuat" yang dibacakan pembaca layar selagi halaman menunggu datanya.
import { pesan } from '@base/helper/message/id.message';
import './penanda-memuat.component.css';

/** Keterangan memuat. */
export function PenandaMemuat() {
  return <div className="memuat" role="status">{pesan('umum.memuat')}</div>;
}
