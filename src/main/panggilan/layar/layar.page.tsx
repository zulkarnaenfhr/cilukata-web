// Halaman telepon (`/panggilan/:tokoh/:topik` dan `.../:babak`): memastikan alamatnya sah untuk bahasa, mode, dan
// kemajuan sekarang, baru memulai panggilan. Topik terkunci tidak bisa dibuka lewat alamat.
import { PenandaMemuat, Tombol } from '@base/components/atoms';
import { LayarPesan } from '@base/components/molecules';
import { TataLetakPelajaran, TataLetakSatuKolom } from '@base/components/templates';
import type { Tokoh } from '@base/entity/panggilan.model';
import { pesan } from '@base/helper/message/id.message';
import { useHalaman, usePemuat, useRouter, useSession } from '@base/hooks';
import { cariTopik, resolvePanggilan, type MuatanPanggilan, type TopikTampil } from '@resolver/panggilan.resolver';
import { pilihanBabak } from '@service/panggilan.service';
import type { Session } from '@service/session.service';
import { useState } from 'react';
import { PanggilanBelumAda } from '../belum-ada.component';
import { LayarTelepon } from './telepon.component';
import './layar.page.css';

/** Bagian alamat halaman telepon. */
export interface PropsLayarPanggilan {
  tokoh: string;
  topik: string;
  /** Babak awal cerita panjang, bila ada di alamat. */
  babak?: string;
}

/** Hasil pemeriksaan alamat. */
type Periksa =
  | { status: 'ok'; tokoh: Tokoh; topik: TopikTampil; babak: number }
  | { status: 'tidakAda' | 'terkunci' };

/** Memeriksa alamat terhadap data, mode, dan kemajuan. */
function periksa(muatan: MuatanPanggilan, session: Session, alamat: PropsLayarPanggilan): Periksa {
  const tokoh = muatan.tokoh.find((t) => t.id === alamat.tokoh);
  const topik = cariTopik(muatan, alamat.topik);
  if (!tokoh || !topik) return { status: 'tidakAda' };
  if (!topik.terbuka) return { status: 'terkunci' };
  if (!muatan.cerita[topik.id]) {
    return alamat.babak === undefined ? { status: 'ok', tokoh, topik, babak: 1 } : { status: 'tidakAda' };
  }
  // Babak yang boleh: yang tersimpan, atau mulai dari awal.
  const boleh = pilihanBabak(session.progress.storyChapter(topik.id));
  const babak = alamat.babak === undefined ? boleh[0]! : Number(alamat.babak);
  return boleh.includes(babak) ? { status: 'ok', tokoh, topik, babak } : { status: 'tidakAda' };
}

/** Halaman telepon. */
export function LayarPanggilanPage(alamat: PropsLayarPanggilan) {
  const session = useSession();
  return session.language === 'japanese' ? <PanggilanBelumAda /> : <LayarSiap {...alamat} />;
}

/** Telepon untuk bahasa yang sudah punya Video Call. */
function LayarSiap(alamat: PropsLayarPanggilan) {
  const session = useSession();
  const muatan = usePemuat(() => resolvePanggilan(session), [session, session.language, session.modes.mode]);
  if (!muatan) return <TataLetakPelajaran><PenandaMemuat /></TataLetakPelajaran>;
  return <Gerbang muatan={muatan} alamat={alamat} />;
}

/** Diperiksa sekali saat masuk: kemajuan yang berubah selama telepon tidak boleh mengusir pelajar. */
function Gerbang({ muatan, alamat }: { muatan: MuatanPanggilan; alamat: PropsLayarPanggilan }) {
  const session = useSession();
  const [hasil] = useState(() => periksa(muatan, session, alamat));
  if (hasil.status !== 'ok') return <Buntu terkunci={hasil.status === 'terkunci'} />;
  return <LayarTelepon session={session} muatan={muatan} tokoh={hasil.tokoh} topik={hasil.topik} babak={hasil.babak} />;
}

/** Alamat yang tidak bisa ditelepon. */
function Buntu({ terkunci }: { terkunci: boolean }) {
  const router = useRouter();
  const judul = pesan(terkunci ? 'panggilan.masihKunci.judul' : 'panggilan.belumAda.judul');
  const akar = useHalaman<HTMLElement>(judul);
  return (
    <TataLetakSatuKolom akarRef={akar} tengah>
      <LayarPesan judul={judul} isi={pesan(terkunci ? 'panggilan.kunciTopik' : 'panggilan.belumAda.isi')} suasana="berpikir">
        <Tombol onKlik={() => router.go('/panggilan')}>{pesan('panggilan.keDaftar')}</Tombol>
      </LayarPesan>
    </TataLetakSatuKolom>
  );
}
