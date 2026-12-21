// Kamus Inggris - Indonesia untuk kursus bahasa Inggris: kosakata dari semua pelajaran, dengan cara baca dan suara.
import { PenandaMemuat, Tombol } from '@base/components/atoms';
import { KolomCari, TombolSuara } from '@base/components/molecules';
import { TataLetakBertab, TataLetakSatuKolom } from '@base/components/templates';
import type { Course } from '@base/entity/course.model';
import { pesan } from '@base/helper/message/id.message';
import { cariKataInggris, daftarKataInggris } from '@base/helper/util/kamus-inggris.util';
import { useHalaman, usePemuat, useSession } from '@base/hooks';
import { useMemo, useState } from 'react';
import { TautanKartu } from '../../kartu-hafalan/tautan-kartu.component';

/** Halaman kamus Inggris: menunggu materi, lalu menampilkan daftarnya. */
export function KamusInggris() {
  const session = useSession();
  const course = usePemuat(() => session.course(), [session, session.language, session.modes.mode]);
  if (!course) return <TataLetakBertab aktif="kamus" bahasa="english"><PenandaMemuat /></TataLetakBertab>;
  return <KamusInggrisIsi course={course} />;
}

/** Isi kamus Inggris. */
function KamusInggrisIsi({ course }: { course: Course }) {
  const session = useSession();
  const akar = useHalaman<HTMLElement>(pesan('kamus.inggris.judul'));
  const [q, setQ] = useState(session.pencarian);
  const semua = useMemo(() => daftarKataInggris(course), [course]);
  const daftar = useMemo(() => cariKataInggris(semua, q), [semua, q]);
  const ubah = (v: string): void => { session.pencarian = v; setQ(v); };

  return (
    <TataLetakBertab aktif="kamus" bahasa="english">
      <TataLetakSatuKolom akarRef={akar} kelas="kamus">
        <h1 className="judul judul--besar" tabIndex={-1}>{pesan('kamus.inggris.judul')}</h1>
        <KolomCari nilai={q} contoh={pesan('kamus.cari.contohInggris')} onUbah={ubah} />
        {q === '' ? <TautanKartu /> : null}
        {q === '' ? <p className="teks-kedua">{pesan('kamus.inggris.jumlah', { n: daftar.length })}</p> : null}
        {daftar.length === 0 ? (
          <div className="kamus__pesan">
            <p role="status">{pesan('kamus.kosong')}</p>
            <Tombol gaya="kedua" onKlik={() => ubah('')}>{pesan('kamus.kosong.tombol')}</Tombol>
          </div>
        ) : (
          <ul className="kamus__hasil" aria-label={pesan('kamus.hasil')}>
            {daftar.map((e) => (
              <li key={e.word} className="kamus__inggris">
                <TombolSuara speech={session.speech} teks={e.word} ukuran={44} bahasa="en-US" />
                <div>
                  <p><span className="kamus__kata" lang="en">{e.word}</span> {session.showPinyin && e.reading ? <span className="kamus__baca">{e.reading}</span> : null}</p>
                  <p>{e.meaning}</p>
                  <p className="kamus__unit">{e.unit}</p>
                </div>
              </li>
            ))}
          </ul>
        )}
      </TataLetakSatuKolom>
    </TataLetakBertab>
  );
}
