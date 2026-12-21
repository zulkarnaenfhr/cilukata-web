// Tab Kamus di kursus Jepang: kamusnya belum ada, jadi hanya keterangan dan jalan ke kartu hafalan.
import { TataLetakBertab, TataLetakSatuKolom } from '@base/components/templates';
import { pesan } from '@base/helper/message/id.message';
import { useHalaman } from '@base/hooks';
import { TautanKartu } from '../../kartu-hafalan/tautan-kartu.component';

/** Keterangan "belum ada" kamus Jepang. */
export function KamusJepang() {
  const akar = useHalaman<HTMLElement>(pesan('kamus.judul'));
  return (
    <TataLetakBertab aktif="kamus" bahasa="japanese">
      <TataLetakSatuKolom akarRef={akar} kelas="kamus">
        <h1 className="judul judul--besar" tabIndex={-1}>{pesan('kamus.judul')}</h1>
        <p>{pesan('kamus.jepang.belum')}</p>
        <TautanKartu />
      </TataLetakSatuKolom>
    </TataLetakBertab>
  );
}
