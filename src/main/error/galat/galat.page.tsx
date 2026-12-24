// Halaman saat memuat atau menggambar halaman lain gagal (mis. materi tidak bisa dimuat).
import { Tombol, PanggungDesa, TokohDesa } from '@base/components/atoms';
import { TataLetakSatuKolom } from '@base/components/templates';
import { useHalaman } from '@base/hooks';
import { pesan } from '@base/helper/message/id.message';
import { bahasaTampilan } from '@base/helper/message/tampilan.message';

/** Gagal jaringan dari `fetch` (Chrome, Safari, Firefox): teks mentahnya berbahasa Inggris. */
const GALAT_JARINGAN = /failed to fetch|load failed|networkerror/i;

/** Rincian galat dari pemuat data berbahasa Indonesia; di tampilan Inggris diganti kalimat yang setara. */
function rincian(mentah: string): string {
  if (bahasaTampilan() !== 'en') return mentah;
  const gagal = /tidak bisa dimuat \((\d+)\)/.exec(mentah);
  if (gagal) return pesan('galat.gagalMuat', { status: gagal[1]! });
  return /tidak valid/.test(mentah) ? pesan('galat.dataRusak') : mentah;
}

/** Halaman galat dengan pesan galatnya dan tombol "Coba lagi". */
export function GalatPage({ galat, onCobaLagi }: { galat: unknown; onCobaLagi: () => void }) {
  const akar = useHalaman<HTMLElement>(pesan('galat.judulTab'));
  const mentah = galat instanceof Error ? galat.message : String(galat);
  const teks = galat instanceof TypeError && GALAT_JARINGAN.test(mentah) ? pesan('galat.jaringan') : rincian(mentah);
  return (
    <TataLetakSatuKolom tengah akarRef={akar}>
      <PanggungDesa tempat="taman" kelas="panggung-desa--pesan"><TokohDesa nama="monyet" ukuran={112} /></PanggungDesa>
      <h1 tabIndex={-1}>{pesan('galat.judul')}</h1>
      <p>{pesan('galat.isi')}</p>
      <p className="teks-kedua">{teks}</p>
      <Tombol onKlik={onCobaLagi}>{pesan('galat.cobaLagi')}</Tombol>
    </TataLetakSatuKolom>
  );
}
