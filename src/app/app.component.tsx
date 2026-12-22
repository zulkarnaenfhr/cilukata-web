// Akar aplikasi: menyediakan sesi lalu menjalankan router dengan daftar rute aplikasi.
import { useEffect } from 'react';
import { pesan } from '@base/helper/message/id.message';
import { useLangganan } from '@base/hooks/use-langganan.hook';
import { PilihModePage } from '@main/mode/pilih/pilih.page';
import type { Session } from '@service/session.service';
import { RUTE_APLIKASI, RUTE_BAWAAN } from './app.routes';
import { Router } from './router';
import { SessionProvider } from './session.provider';

/** Aplikasi Cilukata. `win` hanya diganti oleh tes. */
export function App({ sesi, win }: { sesi: Session; win?: Window }) {
  // `nomorHalaman` naik saat tab lain mengganti mode atau bahasa: router (dan halamannya) dibuat ulang.
  useLangganan(sesi);
  // Pemakaian pertama: hanya layar pilih mode, di alamat mana pun.
  useLangganan(sesi.modes);
  // Bahasa tampilan diganti: seluruh pohon digambar ulang di tempat (halaman tidak dibuat ulang).
  useLangganan(sesi.tampilan);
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
  return (
    <SessionProvider sesi={sesi}>
      {sesi.modes.hasChosen ? <Router key={sesi.nomorHalaman} rute={RUTE_APLIKASI} bawaan={RUTE_BAWAAN} win={win} /> : <PilihModePage />}
    </SessionProvider>
  );
}
