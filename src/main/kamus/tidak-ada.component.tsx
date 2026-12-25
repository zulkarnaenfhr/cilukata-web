// Keterangan bahwa kata atau aksara tidak tersedia (dipakai kedua halaman detail kamus).
import { Tombol } from '@base/components/atoms';
import { LayarPesan } from '@base/components/molecules';
import { TataLetakBertab, TataLetakSatuKolom } from '@base/components/templates';
import { pesan } from '@base/helper/message/id.message';
import { useHalaman, useRouter } from '@base/hooks';

/** Halaman "tidak ada" milik kamus. */
export function KamusTidakAda() {
  const router = useRouter();
  const akar = useHalaman<HTMLElement>(pesan('kamus.tidakAda.judul'));
  return (
    <TataLetakBertab aktif="kamus">
      <TataLetakSatuKolom akarRef={akar}>
        <LayarPesan ikon="kamus" tempat="pustaka" tokoh="beruang" judul={pesan('kamus.tidakAda.judul')} isi={pesan('kamus.tidakAda.isi')}>
          <Tombol gaya="kedua" onKlik={() => router.go('/kamus')}>{pesan('kamus.kosong.tombol')}</Tombol>
        </LayarPesan>
      </TataLetakSatuKolom>
    </TataLetakBertab>
  );
}
