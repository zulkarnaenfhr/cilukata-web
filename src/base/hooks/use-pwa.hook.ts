// Keadaan PWA untuk layar: ada versi baru, petunjuk pasang di layar utama, dan status pemakaian tanpa internet.
import type { CaraPasang } from '@base/entity/pasang.model';
import type { StatusPwa } from '@base/entity/pwa-port.model';
import { useLangganan } from './use-langganan.hook';
import { useSession } from './use-session.hook';

/** Yang dibutuhkan layar dari PWA. */
export interface KeadaanPwa {
  status: StatusPwa;
  /** Versi baru menunggu pelajar. */
  pembaruan: boolean;
  perbarui: () => void;
  /** Petunjuk "Tambah ke Layar Utama" perlu tampil. */
  petunjukPasang: boolean;
  tutupPetunjuk: () => void;
  caraPasang: CaraPasang;
  pasang: () => void;
  akun: boolean;
}

/** Membaca keadaan PWA dan menggambar ulang komponen bila berubah. */
export function usePwa(): KeadaanPwa {
  const sesi = useSession();
  useLangganan(sesi.pwa);
  useLangganan(sesi.petunjukPasang);
  return {
    status: sesi.pwa.status,
    pembaruan: sesi.pwa.status === 'pembaruan',
    perbarui: () => sesi.pwa.perbarui(),
    petunjukPasang: sesi.petunjukPasang.tampil,
    tutupPetunjuk: () => sesi.petunjukPasang.tutup(),
    caraPasang: sesi.petunjukPasang.cara,
    pasang: () => { void sesi.petunjukPasang.pasang(); },
    akun: sesi.akun.aktif,
  };
}
