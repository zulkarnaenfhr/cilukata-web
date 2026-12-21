// Video Call untuk bahasa yang belum punya naskah panggilan (Jepang): hanya keterangan, dipakai hub dan layar telepon.
import { Tombol } from '@base/components/atoms';
import { LayarPesan } from '@base/components/molecules';
import { TataLetakBertab, TataLetakSatuKolom } from '@base/components/templates';
import { pesan } from '@base/helper/message/id.message';
import { useHalaman, useRouter } from '@base/hooks';

/** Keterangan "belum ada" Video Call. */
export function PanggilanBelumAda() {
  const router = useRouter();
  const akar = useHalaman<HTMLElement>(pesan('panggilan.judul'));
  return (
    <TataLetakBertab aktif="panggilan" bahasa="japanese">
      <TataLetakSatuKolom akarRef={akar} tengah>
        <LayarPesan judul={pesan('panggilan.judul')} isi={pesan('panggilan.jepang.belum')} suasana="berpikir">
          <Tombol onKlik={() => router.go('/peta')}>{pesan('umum.kePeta')}</Tombol>
        </LayarPesan>
      </TataLetakSatuKolom>
    </TataLetakBertab>
  );
}
