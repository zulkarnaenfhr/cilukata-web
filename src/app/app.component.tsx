// Akar aplikasi: menyediakan sesi lalu menjalankan router dengan daftar rute aplikasi.
import { useLangganan } from '@base/hooks/use-langganan.hook';
import type { Session } from '@service/session.service';
import { RUTE_APLIKASI, RUTE_BAWAAN } from './app.routes';
import { Router } from './router';
import { SessionProvider } from './session.provider';

/** Aplikasi Cilukata. `win` hanya diganti oleh tes. */
export function App({ sesi, win }: { sesi: Session; win?: Window }) {
  // `nomorHalaman` naik saat tab lain mengganti mode atau bahasa: router (dan halamannya) dibuat ulang.
  useLangganan(sesi);
  return (
    <SessionProvider sesi={sesi}>
      <Router key={sesi.nomorHalaman} rute={RUTE_APLIKASI} bawaan={RUTE_BAWAAN} win={win} />
    </SessionProvider>
  );
}
