// Pemberitahuan tentang aplikasinya sendiri di atas layar utama: "Versi baru tersedia" (dengan tombol perbarui) dan
// petunjuk "Tambah ke Layar Utama" untuk iPhone dan iPad. Wadahnya selalu ada (`role="status"`) supaya pembaca layar
// mengumumkan kartu yang muncul belakangan.
import { KartuPemberitahuan } from '@base/components/molecules';
import { pesan } from '@base/helper/message/id.message';

/** Pilihan pemberitahuan (cocok dengan `KeadaanPwa` dari `usePwa`). */
export interface PropsPemberitahuanAplikasi {
  pembaruan: boolean;
  perbarui: () => void;
  petunjukPasang: boolean;
  tutupPetunjuk: () => void;
}

/** Pemberitahuan aplikasi. Tanpa isi bila tidak ada yang perlu disampaikan. */
export function PemberitahuanAplikasi({ pembaruan, perbarui, petunjukPasang, tutupPetunjuk }: PropsPemberitahuanAplikasi) {
  return (
    <div role="status">
      {pembaruan ? (
        <KartuPemberitahuan judul={pesan('pwa.pembaruan.judul')} isi={pesan('pwa.pembaruan.isi')} aksi={{ teks: pesan('pwa.pembaruan.tombol'), onKlik: perbarui }} />
      ) : null}
      {petunjukPasang ? (
        <KartuPemberitahuan judul={pesan('pwa.pasang.judul')} isi={pesan('pwa.pasang.isi')} onTutup={tutupPetunjuk} labelTutup={pesan('pwa.pasang.tutup')} />
      ) : null}
    </div>
  );
}
