// Penyedia sesi: memasang `Session` (kemajuan, mode, suara, materi) supaya semua halaman bisa memakai `useSession()`.
import { SessionContext } from '@base/hooks/use-session.hook';
import type { Session } from '@service/session.service';
import type { ReactNode } from 'react';

/** Menyediakan `sesi` kepada semua komponen di dalamnya. */
export function SessionProvider({ sesi, children }: { sesi: Session; children: ReactNode }) {
  return <SessionContext.Provider value={sesi}>{children}</SessionContext.Provider>;
}
