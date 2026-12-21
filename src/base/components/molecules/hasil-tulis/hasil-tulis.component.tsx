// Keterangan hasil setelah selesai menulis satu aksara (padanan `ResultBanner` di iOS).
import { Ikon } from '@base/components/atoms';
import { pesan } from '@base/helper/message/id.message';
import './hasil-tulis.component.css';

/** Hasil menulis: tanpa salah, atau banyaknya goresan yang meleset. */
export function HasilTulis({ salah }: { salah: number }) {
  return (
    <div className="hasil-tulis" role="status">
      <Ikon nama="periksa" ukuran={22} />
      <p>{salah === 0 ? pesan('tulis.hasil.tepat') : pesan('tulis.hasil.meleset', { n: salah })}</p>
    </div>
  );
}
