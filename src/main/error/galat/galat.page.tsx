// Halaman saat memuat atau menggambar halaman lain gagal (mis. materi tidak bisa dimuat).
import { Tombol } from '@base/components/atoms';
import { TataLetakSatuKolom } from '@base/components/templates';
import { useHalaman } from '@base/hooks';
import { pesan } from '@base/helper/message/id.message';

/** Gagal jaringan dari `fetch` (Chrome, Safari, Firefox): teks mentahnya berbahasa Inggris. */
const GALAT_JARINGAN = /failed to fetch|load failed|networkerror/i;

/** Halaman galat dengan pesan galatnya dan tombol "Coba lagi". */
export function GalatPage({ galat, onCobaLagi }: { galat: unknown; onCobaLagi: () => void }) {
  const akar = useHalaman<HTMLElement>(pesan('galat.judulTab'));
  const mentah = galat instanceof Error ? galat.message : String(galat);
  const teks = galat instanceof TypeError && GALAT_JARINGAN.test(mentah) ? pesan('galat.jaringan') : mentah;
  return (
    <TataLetakSatuKolom tengah akarRef={akar}>
      <h1 tabIndex={-1}>{pesan('galat.judul')}</h1>
      <p>{pesan('galat.isi')}</p>
      <p className="teks-kedua">{teks}</p>
      <Tombol onKlik={onCobaLagi}>{pesan('galat.cobaLagi')}</Tombol>
    </TataLetakSatuKolom>
  );
}
