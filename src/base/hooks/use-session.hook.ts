// Konteks sesi: semua komponen dan halaman mengambil `Session` (kemajuan, mode, suara, materi) lewat hook ini.
// Penyedianya ada di `@app/session.provider`.
import { createContext, useContext } from 'react';
import type { Session } from '@service/session.service';

/** Konteks yang diisi `SessionProvider`. */
export const SessionContext = createContext<Session | null>(null);

/** Mengambil sesi aplikasi. Galat bila dipakai di luar `SessionProvider`. */
export function useSession(): Session {
  const sesi = useContext(SessionContext);
  if (!sesi) throw new Error('useSession dipakai di luar SessionProvider');
  return sesi;
}
