// Keterangan bahwa kata atau aksara tidak tersedia (dipakai kedua halaman detail kamus).
import { Tombol } from '@base/components/atoms';
import { TataLetakBertab, TataLetakSatuKolom } from '@base/components/templates';
import { pesan } from '@base/helper/message/id.message';
import { useHalaman, useRouter } from '@base/hooks';

/** Halaman "tidak ada" milik kamus. */
export function KamusTidakAda() {
  const router = useRouter();
  const akar = useHalaman<HTMLElement>(pesan('kamus.tidakAda.judul'));
  return (
    <TataLetakBertab aktif="kamus">
      <TataLetakSatuKolom tengah akarRef={akar}>
        <h1 tabIndex={-1}>{pesan('kamus.tidakAda.judul')}</h1>
        <p>{pesan('kamus.tidakAda.isi')}</p>
        <Tombol gaya="kedua" onKlik={() => router.go('/kamus')}>{pesan('kamus.kosong.tombol')}</Tombol>
      </TataLetakSatuKolom>
    </TataLetakBertab>
  );
}
