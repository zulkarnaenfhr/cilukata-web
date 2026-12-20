// Akar aplikasi: menyediakan sesi lalu menjalankan router dengan daftar rute aplikasi.
import type { Session } from '@service/session.service';
import { RUTE_APLIKASI, RUTE_BAWAAN } from './app.routes';
import { Router } from './router';
import { SessionProvider } from './session.provider';

/** Aplikasi Cilukata. `win` hanya diganti oleh tes. */
export function App({ sesi, win }: { sesi: Session; win?: Window }) {
  return (
    <SessionProvider sesi={sesi}>
      <Router rute={RUTE_APLIKASI} bawaan={RUTE_BAWAAN} win={win} />
    </SessionProvider>
  );
}
