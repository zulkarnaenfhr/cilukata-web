// Halaman untuk alamat yang tidak dikenal.
import { Tombol } from '@base/components/atoms';
import { TataLetakSatuKolom } from '@base/components/templates';
import { useHalaman, useRouter } from '@base/hooks';
import { pesan } from '@base/helper/message/id.message';

/** Halaman "tidak ketemu" dengan tombol kembali ke peta. */
export function TidakAdaPage() {
  const router = useRouter();
  const akar = useHalaman<HTMLElement>(pesan('router.tidakAda.judulTab'));
  return (
    <TataLetakSatuKolom tengah akarRef={akar}>
      <h1 tabIndex={-1}>{pesan('router.tidakAda.judul')}</h1>
      <p>{pesan('router.tidakAda.isi')}</p>
      <Tombol onKlik={() => router.go('/peta')}>{pesan('umum.kePeta')}</Tombol>
    </TataLetakSatuKolom>
  );
}
