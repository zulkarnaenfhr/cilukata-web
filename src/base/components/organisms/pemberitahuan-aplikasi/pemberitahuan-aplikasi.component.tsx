// Pemberitahuan tentang aplikasinya sendiri di atas layar utama: "Versi baru tersedia" (dengan tombol perbarui) dan
// ajakan menyimpan aplikasi ke layar utama. Wadahnya selalu ada (`role="status"`) supaya pembaca layar
// mengumumkan kartu yang muncul belakangan.
import { KartuPemberitahuan, TombolPasang } from '@base/components/molecules';
import type { CaraPasang } from '@base/entity/pasang.model';
import { pesan } from '@base/helper/message/id.message';

/** Pilihan pemberitahuan (cocok dengan `KeadaanPwa` dari `usePwa`). */
export interface PropsPemberitahuanAplikasi {
  pembaruan: boolean;
  perbarui: () => void;
  petunjukPasang: boolean;
  tutupPetunjuk: () => void;
  caraPasang: CaraPasang;
  pasang: () => void;
  /** Ada akun: kemajuan ikut ke aplikasi terpasang. */
  akun?: boolean;
}

/** Pemberitahuan aplikasi. Tanpa isi bila tidak ada yang perlu disampaikan. */
export function PemberitahuanAplikasi({ pembaruan, perbarui, petunjukPasang, tutupPetunjuk, caraPasang, pasang, akun = false }: PropsPemberitahuanAplikasi) {
  return (
    <div role="status">
      {pembaruan ? (
        <KartuPemberitahuan judul={pesan('pwa.pembaruan.judul')} isi={pesan('pwa.pembaruan.isi')} aksi={{ teks: pesan('pwa.pembaruan.tombol'), onKlik: perbarui }} />
      ) : null}
      {petunjukPasang ? (
        <KartuPemberitahuan judul={pesan('pwa.pasang.judul')} isi={pesan(akun ? 'pwa.pasang.isi.akun' : 'pwa.pasang.isi')} onTutup={tutupPetunjuk} labelTutup={pesan('pwa.pasang.tutup')}>
          <TombolPasang cara={caraPasang} pasang={pasang} />
        </KartuPemberitahuan>
      ) : null}
    </div>
  );
}
