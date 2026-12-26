// Akar aplikasi: menyediakan sesi lalu menjalankan router dengan daftar rute aplikasi.
import { useEffect, useSyncExternalStore } from 'react';
import { pesan } from '@base/helper/message/id.message';
import { useLangganan } from '@base/hooks/use-langganan.hook';
import { PilihModePage } from '@main/mode/pilih/pilih.page';
import { MasukPage } from '@main/akun/masuk/masuk.page';
import { PilihKemajuanPage } from '@main/akun/pilih-kemajuan/pilih-kemajuan.page';
import { PenandaMemuat } from '@base/components/atoms';
import type { ReactNode } from 'react';
import type { Session } from '@service/session.service';
import { RUTE_APLIKASI, RUTE_BAWAAN } from './app.routes';
import { Router } from './router';
import { Coba } from './coba.component';
import { SessionProvider } from './session.provider';

/** Aplikasi Cilukata. `win` hanya diganti oleh tes. */
export function App({ sesi, win }: { sesi: Session; win?: Window }) {
  // `nomorHalaman` naik saat tab lain mengganti mode atau bahasa: router (dan halamannya) dibuat ulang.
  useLangganan(sesi);
  // Pemakaian pertama: hanya layar pilih mode, di alamat mana pun.
  useLangganan(sesi.modes);
  // Bahasa tampilan diganti: seluruh pohon digambar ulang di tempat (halaman tidak dibuat ulang).
  useLangganan(sesi.tampilan);
  // Masuk, keluar, dan pemeriksaan kemajuan akun.
  useLangganan(sesi.akun);
  const tampilan = sesi.tampilan.bahasa;
  // Keterangan halaman di luar React ikut bahasa tampilan.
  useEffect(() => {
    document.documentElement.lang = tampilan;
    document.querySelector('meta[name="description"]')?.setAttribute('content', pesan('app.deskripsi'));
    document.querySelector('link[rel="manifest"]')?.setAttribute('href', tampilan === 'en' ? './manifest.en.webmanifest' : './manifest.webmanifest');
  }, [tampilan]);
  // Bahasa belajar ditandai di <html> supaya tulisan Jepang memakai huruf Jepang (lihat app.css).
  useEffect(() => {
    const tandai = (): void => { document.documentElement.dataset.bahasa = sesi.language; };
    tandai();
    return sesi.progress.subscribe(tandai);
  }, [sesi]);
  return <SessionProvider sesi={sesi}>{layar(sesi, win)}</SessionProvider>;
}

/** Layar yang berlaku: wajib masuk dulu, lalu memilih kemajuan bila berbeda, lalu pilih mode, lalu aplikasi. */
function layar(sesi: Session, win: Window | undefined): ReactNode {
  // Sedang menyelesaikan masuk lewat Google: tunggu, jangan tampilkan layar masuk dulu.
  if (sesi.akun.aktif && !sesi.akun.masuk) return sesi.akun.memuat ? <PenandaMemuat /> : <BelumMasuk sesi={sesi} win={win ?? window} />;
  if (sesi.akun.pilihan) return <PilihKemajuanPage />;
  if (sesi.akun.memuat) return <PenandaMemuat />;
  if (!sesi.modes.hasChosen) return <PilihModePage />;
  return <Router key={sesi.nomorHalaman} rute={RUTE_APLIKASI} bawaan={RUTE_BAWAAN} win={win} />;
}

/** Belum masuk: layar masuk, kecuali di `#/coba`. */
function BelumMasuk({ sesi, win }: { sesi: Session; win: Window }) {
  const hash = useSyncExternalStore(
    (fn) => { win.addEventListener('hashchange', fn); return () => win.removeEventListener('hashchange', fn); },
    () => win.location.hash,
  );
  return hash === '#/coba' ? <Coba sesi={sesi} win={win} /> : <MasukPage />;
}
