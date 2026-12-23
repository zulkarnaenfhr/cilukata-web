// Akun dan perangkat punya kemajuan berbeda: pengguna memilih satu sebelum ada yang diubah.
import { Panda, Peringatan, Tombol } from '@base/components/atoms';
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
      <Panda ukuran={96} />
      <h1 className="judul judul--besar" tabIndex={-1}>{pesan('akun.pilih.judul')}</h1>
      <p className="teks-kedua">{pesan('akun.pilih.isi')}</p>
      {galat ? <Peringatan>{pesan('akun.galat.offline')}</Peringatan> : null}
      <Tombol onKlik={() => pilih('akun')}>{pesan('akun.pilih.akun', isi(pilihan.akun))}</Tombol>
      <Tombol gaya="kedua" onKlik={() => pilih('perangkat')}>{pesan('akun.pilih.perangkat', isi(pilihan.perangkat))}</Tombol>
    </TataLetakSatuKolom>
  );
}
