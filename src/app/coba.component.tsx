// Percobaan tanpa akun (`#/coba`): satu telepon salam dengan panda. Pindah alamat dari sini kembali ke layar masuk.
import { LayarPanggilanPage } from '@main/panggilan/layar/layar.page';
import type { Session } from '@service/session.service';
import { useState } from 'react';
import { Router } from './router';
import { SessionProvider } from './session.provider';

const RUTE_COBA = [{ pola: '/coba', tampil: () => <LayarPanggilanPage tokoh="panda" topik="b1" /> }];

/** Telepon percobaan dengan sesi sementara, supaya kemajuan asli di perangkat tidak tersentuh. */
export function Coba({ sesi, win }: { sesi: Session; win: Window }) {
  const [tamu] = useState(() => sesi.sesiTamu());
  return <SessionProvider sesi={tamu}><Router rute={RUTE_COBA} win={win} /></SessionProvider>;
}
