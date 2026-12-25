// Kotak tautan ke Kartu hafalan di halaman Kamus, dengan jumlah kartu yang perlu diulas.
import { Ikon, TokohDesa } from '@base/components/atoms';
import { pesan } from '@base/helper/message/id.message';
import { useLangganan, usePemuat, useSession } from '@base/hooks';
import { resolveKartu } from '@resolver/kartu.resolver';
import './tautan-kartu.component.css';

/** Tautan ke halaman kartu. Bila kartunya belum bisa dimuat, jumlahnya tidak ditampilkan. */
export function TautanKartu() {
  const session = useSession();
  useLangganan(session.library);
  const kartu = usePemuat(() => resolveKartu(session).catch(() => null), [session, session.modes.mode]);
  const sekarang = session.progress.clock().getTime();
  const ket = !kartu ? '' : kartu.length === 0 ? pesan('kartu.tautan.kosong') : pesan('kartu.tautan.perlu', { n: kartu.filter((k) => k.due <= sekarang).length });
  return (
    <a className="tautan-kartu" href="#/kartu">
      <span className="foto" aria-hidden="true"><TokohDesa nama="kelinci" ukuran={54} /></span>
      <span className="tautan-kartu__judul">{pesan('kartu.judul')}</span>
      <span className="tautan-kartu__ket">{ket}</span>
      <Ikon nama="kembali" ukuran={16} />
    </a>
  );
}
