// Halaman untuk alamat yang tidak dikenal.
import { Tombol } from '@base/components/atoms';
import { LayarPesan } from '@base/components/molecules';
import { TataLetakSatuKolom } from '@base/components/templates';
import { useHalaman, useRouter } from '@base/hooks';
import { pesan } from '@base/helper/message/id.message';

/** Halaman "tidak ketemu" dengan tombol kembali ke peta. */
export function TidakAdaPage() {
  const router = useRouter();
  const akar = useHalaman<HTMLElement>(pesan('router.tidakAda.judulTab'));
  return (
    <TataLetakSatuKolom tengah akarRef={akar}>
      <LayarPesan tempat="kota" tokoh="monyet" judul={pesan('router.tidakAda.judul')} isi={pesan('router.tidakAda.isi')}>
        <Tombol onKlik={() => router.go('/peta')}>{pesan('umum.kePeta')}</Tombol>
      </LayarPesan>
    </TataLetakSatuKolom>
  );
}
