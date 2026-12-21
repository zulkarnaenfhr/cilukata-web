// Kamus Jepang: daftar kata Jepang yang bisa dicari lewat kana, romaji, kanji, dan arti, dengan ikon suara (ja-JP).
// Berkasnya (`data/kamus_ja.json`) dimuat saat tab dibuka dan diingat sesi ini. Mode Anak menyembunyikan kata yang
// tidak pantas (`service/kamus-jepang.service.ts`).
import { PenandaMemuat, Tombol } from '@base/components/atoms';
import { KolomCari, TombolSuara } from '@base/components/molecules';
import { TataLetakBertab, TataLetakSatuKolom } from '@base/components/templates';
import type { EntriKataJepang } from '@base/entity/kamus-jepang.model';
import { pesan } from '@base/helper/message/id.message';
import { cariKataJepang } from '@base/helper/util/kamus-jepang.util';
import { useHalaman, useSession } from '@base/hooks';
import { saringAnakJepang } from '@service/kamus-jepang.service';
import { useEffect, useMemo, useState } from 'react';
import { TautanKartu } from '../../kartu-hafalan/tautan-kartu.component';

/** Keadaan pemuatan: berhasil dengan daftar, atau gagal. */
type Keadaan = { data: EntriKataJepang[] } | { galat: true } | null;

/** Halaman Kamus Jepang: menunggu berkasnya, lalu menampilkan pencarian. */
export function KamusJepang() {
  const session = useSession();
  const akar = useHalaman<HTMLElement>(pesan('kamus.judul'));
  const [keadaan, setKeadaan] = useState<Keadaan>(null);
  /** Naik saat "Coba lagi" ditekan. */
  const [ulang, setUlang] = useState(0);

  useEffect(() => {
    let batal = false;
    setKeadaan(null);
    session.kamusJepang.muat().then(
      (data) => { if (!batal) setKeadaan({ data }); },
      () => { if (!batal) setKeadaan({ galat: true }); },
    );
    return () => { batal = true; };
  }, [session, ulang]);

  return (
    <TataLetakBertab aktif="kamus" bahasa="japanese">
      <TataLetakSatuKolom akarRef={akar} kelas="kamus">
        <h1 className="judul judul--besar" tabIndex={-1}>{pesan('kamus.judul')}</h1>
        {keadaan && 'galat' in keadaan ? (
          <div className="kamus__pesan" role="alert">
            <p>{pesan('kamus.jepang.galat')}</p>
            <Tombol gaya="kedua" onKlik={() => setUlang((n) => n + 1)}>{pesan('galat.cobaLagi')}</Tombol>
          </div>
        ) : null}
        {keadaan && 'data' in keadaan ? <KamusJepangIsi daftar={keadaan.data} /> : null}
        {keadaan === null ? <PenandaMemuat /> : null}
      </TataLetakSatuKolom>
    </TataLetakBertab>
  );
}

/** Isi kamus setelah berkasnya ada: kotak cari, kata, dan jumlah. */
function KamusJepangIsi({ daftar }: { daftar: EntriKataJepang[] }) {
  const session = useSession();
  const anak = session.modes.restricted;
  const tersedia = useMemo(() => (anak ? saringAnakJepang(daftar) : daftar), [daftar, anak]);
  const [q, setQ] = useState(session.pencarian);
  const ubah = (v: string): void => { session.pencarian = v; setQ(v); };
  const { hasil, jumlah } = useMemo(() => cariKataJepang(tersedia, q), [tersedia, q]);
  const kosong = q.trim() === '';

  return (
    <>
      <KolomCari nilai={q} contoh={pesan('kamus.jepang.cari')} onUbah={ubah} />
      {kosong ? <TautanKartu /> : null}
      {kosong ? (
        <>
          <p className="teks-kedua">{pesan('kamus.jepang.jumlah', { n: tersedia.length })}</p>
          <p className="teks-kedua kamus__sumber">{pesan('kamus.jepang.sumber')}</p>
        </>
      ) : null}
      {!kosong && hasil.length === 0 ? (
        <div className="kamus__pesan">
          <p role="status">{pesan('kamus.kosong')}</p>
          <Tombol gaya="kedua" onKlik={() => ubah('')}>{pesan('kamus.kosong.tombol')}</Tombol>
        </div>
      ) : null}
      {hasil.length > 0 ? (
        <>
          <ul className="kamus__hasil" aria-label={pesan('kamus.hasil')}>
            {hasil.map((e, i) => (
              <li key={`${e.tulisan}-${e.kana}-${i}`} className="kamus__inggris">
                <TombolSuara speech={session.speech} teks={e.kana} ukuran={44} bahasa="ja-JP" />
                <div>
                  <p>
                    <span className="kamus__kata" lang="ja">{e.tulisan}</span>{' '}
                    {session.showPinyin && e.kana !== e.tulisan ? <span className="kamus__baca" lang="ja">{e.kana}</span> : null}{' '}
                    {session.showPinyin ? <span className="kamus__baca">{e.romaji}</span> : null}
                  </p>
                  {e.idn ? (
                    <p><span lang="id">{e.idn}</span></p>
                  ) : (
                    <p><span lang="en">{e.en}</span> <span className="kamus__unit">({pesan('kamus.jepang.inggris')})</span></p>
                  )}
                </div>
              </li>
            ))}
          </ul>
          {jumlah > hasil.length ? <p className="teks-kedua" role="status">{pesan('kamus.jepang.terpotong', { n: hasil.length, total: jumlah })}</p> : null}
        </>
      ) : null}
    </>
  );
}
