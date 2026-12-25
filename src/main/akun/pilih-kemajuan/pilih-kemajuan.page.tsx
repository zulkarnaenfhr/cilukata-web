// Akun dan perangkat punya kemajuan berbeda: pengguna memilih satu sebelum ada yang diubah.
import { Peringatan, Tombol } from '@base/components/atoms';
import { LayarPesan } from '@base/components/molecules';
import { TataLetakSatuKolom } from '@base/components/templates';
import { pesan } from '@base/helper/message/id.message';
import { angka } from '@base/helper/util/teks.util';
import { useHalaman, useSession } from '@base/hooks';
import { useState } from 'react';

/** Halaman pilihan kemajuan. */
export function PilihKemajuanPage() {
  const { akun } = useSession();
  const akar = useHalaman<HTMLElement>(pesan('akun.pilih.judul'));
  const [galat, setGalat] = useState(false);
  const pilihan = akun.pilihan;
  if (!pilihan) return null;

  const pilih = (sumber: 'akun' | 'perangkat'): void => {
    setGalat(false);
    void akun.pilih(sumber).catch(() => setGalat(true));
  };
  const isi = (r: { xp: number; pelajaran: number }) => ({ xp: angka(r.xp), n: angka(r.pelajaran) });

  return (
    <TataLetakSatuKolom tengah akarRef={akar}>
      <LayarPesan tempat="pustaka" tokoh="panda" judul={pesan('akun.pilih.judul')} isi={pesan('akun.pilih.isi')}>
        {galat ? <Peringatan>{pesan('akun.galat.offline')}</Peringatan> : null}
        <Tombol onKlik={() => pilih('akun')}>{pesan('akun.pilih.akun', isi(pilihan.akun))}</Tombol>
        <Tombol gaya="kedua" onKlik={() => pilih('perangkat')}>{pesan('akun.pilih.perangkat', isi(pilihan.perangkat))}</Tombol>
      </LayarPesan>
    </TataLetakSatuKolom>
  );
}
