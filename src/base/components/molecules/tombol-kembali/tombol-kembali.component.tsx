// Tombol "Kembali" di halaman detail: mundur ke halaman sebelumnya, atau ke `cadangan` bila halaman ini yang pertama dibuka.
import { Ikon, Tombol } from '@base/components/atoms';
import { pesan } from '@base/helper/message/id.message';

/** Pilihan tombol kembali. */
export interface PropsTombolKembali {
  /** Dipanggil bila tidak ada riwayat untuk dimundurkan. */
  cadangan: () => void;
  /** Riwayat browser (tes memberi tiruan). */
  riwayat?: Pick<History, 'length' | 'back'>;
}

/** Tombol kembali. */
export function TombolKembali({ cadangan, riwayat = window.history }: PropsTombolKembali) {
  return (
    <Tombol gaya="kedua" kelas="btn--kecil" onKlik={() => (riwayat.length > 1 ? riwayat.back() : cadangan())}>
      <Ikon nama="kembali" ukuran={20} />{pesan('kamus.kembali')}
    </Tombol>
  );
}
