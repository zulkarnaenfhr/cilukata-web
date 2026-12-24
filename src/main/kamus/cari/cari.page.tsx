// Halaman Kamus (tab Kamus). Kursus Mandarin: cari dengan Hanzi, pinyin, bahasa Indonesia, atau bahasa Inggris
// (padanan `DictionaryView` di iOS). Kursus Inggris: kosakata dari materi (`kamus-inggris.component.tsx`).
// Kursus Jepang: kamus kata Jepang (`kamus-jepang.component.tsx`, data `kamus_ja.json`).
// Riwayat, tulisan tangan, dan pembaca teks belum ada di web; kartu hafalan punya halaman sendiri (`/kartu`).
import { PenandaMemuat, Tombol, PanggungDesa, TokohDesa } from '@base/components/atoms';
import { BarisKata, KolomCari } from '@base/components/molecules';
import { TataLetakBertab, TataLetakSatuKolom } from '@base/components/templates';
import type { EntriKamus } from '@base/entity/kamus.model';
import { pesan, type KunciPesan } from '@base/helper/message/id.message';
import { useHalaman, useLangganan, useSession } from '@base/hooks';
import { dariHash } from '@base/helper/util/rute.util';
import { useEffect, useState } from 'react';
import { TautanKartu } from '../../kartu-hafalan/tautan-kartu.component';
import { KamusInggris } from './kamus-inggris.component';
import { KamusJepang } from './kamus-jepang.component';
import './cari.page.css';

/** Jeda sesudah ketikan terakhir sebelum mencari (md), supaya tidak mengambil data di setiap huruf. */
export const JEDA_CARI = 250;

/** Halaman Kamus. */
export function CariPage() {
  const session = useSession();
  useLangganan(session.progress);
  // Kata kunci sengaja diingat hanya selama pindah ke kata atau aksara (lalu kembali dengan tombol kembali, hasilnya
  // masih ada). Bila pindah ke halaman lain di luar Kamus, kata kunci dilupakan supaya Kamus berikutnya mulai kosong.
  // Alamat dibaca dari hash karena saat halaman ini dilepas, hash sudah menuju halaman tujuan.
  useEffect(() => () => {
    const alamat = dariHash(window.location.hash);
    if (alamat !== '/kamus' && !alamat.startsWith('/kamus/')) session.pencarian = '';
  }, [session]);
  if (session.language === 'japanese') return <KamusJepang />;
  return session.language === 'english' ? <KamusInggris /> : <CariMandarin />;
}

/** Hasil untuk satu kata kunci: daftar, atau gagal memuat. */
type Hasil = { q: string; daftar: EntriKamus[] | null };

/** Tips mencari di halaman awal. */
const TIPS: readonly [KunciPesan, KunciPesan][] = [
  ['kamus.tips.hanzi', 'kamus.tips.hanzi.isi'], ['kamus.tips.pinyin', 'kamus.tips.pinyin.isi'],
  ['kamus.tips.idn', 'kamus.tips.idn.isi'], ['kamus.tips.en', 'kamus.tips.en.isi'],
];

/** Kamus Mandarin. */
function CariMandarin() {
  const session = useSession();
  const akar = useHalaman<HTMLElement>(pesan('kamus.judul'));
  const [q, setQ] = useState(session.pencarian);
  const [hasil, setHasil] = useState<Hasil | null>(null);
  /** Naik saat "Coba lagi" ditekan. */
  const [ulang, setUlang] = useState(0);
  const kosong = q.trim() === '';

  useEffect(() => {
    session.pencarian = q;
    if (q.trim() === '') { setHasil(null); return; }
    let batal = false;
    const jadwal = window.setTimeout(() => {
      session.kamus.search(q).then(
        (daftar) => { if (!batal) setHasil({ q, daftar }); },
        () => { if (!batal) setHasil({ q, daftar: null }); },
      );
    }, JEDA_CARI);
    return () => { batal = true; window.clearTimeout(jadwal); };
  }, [q, session, ulang]);

  const mencari = !kosong && hasil?.q !== q;
  return (
    <TataLetakBertab aktif="kamus">
      <TataLetakSatuKolom akarRef={akar} kelas="kamus">
        <PanggungDesa tempat="pustaka" kelas="panggung-desa--kepala"><TokohDesa nama="panda" ukuran={112} /><TokohDesa nama="pipit" ukuran={70} tunda={1} /></PanggungDesa>
        <h1 className="judul judul--besar" tabIndex={-1}>{pesan('kamus.judul')}</h1>
        <KolomCari nilai={q} contoh={pesan('kamus.cari.contoh')} onUbah={setQ} />
        <div role="status">{mencari ? <p className="teks-kedua">{pesan('kamus.mencari')}</p> : null}</div>

        {kosong ? <TautanKartu /> : null}
        {kosong ? (
          <section className="kamus__tips" aria-labelledby="kamus-tips">
            <h2 id="kamus-tips" className="judul">{pesan('kamus.tips')}</h2>
            <dl>
              {TIPS.map(([nama, isi]) => (
                <div key={nama} className="kamus__tip"><dt>{pesan(nama)}</dt><dd>{pesan(isi)}</dd></div>
              ))}
            </dl>
            <p className="teks-kedua kamus__sumber">{pesan('kamus.sumber')}</p>
          </section>
        ) : null}

        {!kosong && hasil && hasil.daftar === null && !mencari ? (
          <div className="kamus__pesan" role="alert">
            <p>{pesan('kamus.galat')}</p>
            <Tombol gaya="kedua" onKlik={() => { setHasil(null); setUlang((n) => n + 1); }}>{pesan('galat.cobaLagi')}</Tombol>
          </div>
        ) : null}

        {!kosong && !mencari && hasil?.daftar?.length === 0 ? (
          <div className="kamus__pesan">
            <p role="status">{pesan('kamus.kosong')}</p>
            <Tombol gaya="kedua" onKlik={() => setQ('')}>{pesan('kamus.kosong.tombol')}</Tombol>
          </div>
        ) : null}

        {!kosong && hasil?.daftar && hasil.daftar.length > 0 ? (
          <ul className="kamus__hasil" aria-label={pesan('kamus.hasil')} aria-busy={mencari}>
            {hasil.daftar.map((e) => <li key={e.id}><BarisKata entri={e} /></li>)}
          </ul>
        ) : null}
        {mencari && !hasil?.daftar?.length ? <PenandaMemuat /> : null}
      </TataLetakSatuKolom>
    </TataLetakBertab>
  );
}
