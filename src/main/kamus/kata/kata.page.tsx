// Halaman detail satu kata: tulisan, pinyin, suara, arti, bacaan lain, aksara penyusun, contoh kalimat, dan kata
// terkait. Padanan `EntryView` di iOS, tanpa simpan ke kartu hafalan.
import { Ikon, Kartu, Lencana, PenandaMemuat, Tombol, TokohDesa } from '@base/components/atoms';
import { BarisHuruf, BarisKalimat, BarisKata, TombolKembali, TombolSuara, KepalaGambar } from '@base/components/molecules';
import { TataLetakBertab, TataLetakSatuKolom } from '@base/components/templates';
import { artiInggris, artiSingkat } from '@base/entity/kamus.model';
import { PESAN, pesan, type KunciPesan } from '@base/helper/message/id.message';
import { alamatLatihan } from '@base/helper/util/alamat-kamus.util';
import { idKata } from '@base/helper/util/kata.util';
import { useHalaman, useLangganan, usePemuat, useRouter, useSession } from '@base/hooks';
import { resolveKata, type DataKata } from '@resolver/kata.resolver';
import type { ReactNode } from 'react';
import { KamusTidakAda } from '../tidak-ada.component';
import './kata.page.css';

/** Nama lengkap jenis kata dari singkatan buku; bisa lebih dari satu dipisah "/". */
function namaKelas(cls: string): string {
  return cls.split('/').map((k) => (`kelas.${k}` in PESAN ? pesan(`kelas.${k}` as KunciPesan) : k)).join(' / ');
}

/** Halaman detail kata. */
export function KataPage({ kata, id }: { kata: string; id: string }) {
  const session = useSession();
  const hasil = usePemuat(() => resolveKata(session, kata, Number(id)), [session, kata, id]);
  if (!hasil) return <TataLetakBertab aktif="kamus"><PenandaMemuat /></TataLetakBertab>;
  return hasil.data ? <KataIsi data={hasil.data} /> : <KamusTidakAda />;
}

/** Bagian berjudul. */
function Bagian({ judul, children }: { judul: string; children: ReactNode }) {
  return <section className="detail__bagian"><h2 className="judul">{judul}</h2>{children}</section>;
}

/** Isi detail kata. */
function KataIsi({ data }: { data: DataKata }) {
  const { entri, lain, huruf, kalimat, terkait } = data;
  const session = useSession();
  const router = useRouter();
  const akar = useHalaman<HTMLElement>(entri.simp);
  const inggris = artiInggris(entri);
  useLangganan(session.library);
  const tersimpan = session.library.tersimpan(idKata(entri.simp, entri.py));

  return (
    <TataLetakBertab aktif="kamus">
      <TataLetakSatuKolom akarRef={akar} kelas="detail berlembar">
        <KepalaGambar tempat="pustaka" tinggi={300} kembali={<TombolKembali bulat cadangan={() => router.go('/kamus')} />} pil={pesan('kamus.judul')}><TokohDesa nama="beruang" ukuran={170} /></KepalaGambar>
        <div className="lembar">
        <header className="detail__kepala">
          <div>
            <h1 className="detail__simp hanzi" lang="zh-CN" tabIndex={-1}>{entri.simp}</h1>
            {entri.trad !== entri.simp ? <p className="teks-kedua">{pesan('kamus.tradisional', { trad: entri.trad })}</p> : null}
            <p className="detail__py">{entri.py}</p>
          </div>
          <div className="detail__suara">
            <TombolSuara speech={session.speech} teks={entri.simp} ukuran={56} bahasa="zh-CN" />
            <TombolSuara speech={session.speech} teks={entri.simp} ukuran={56} bahasa="zh-CN" pelan />
          </div>
        </header>
        {entri.cls || entri.book ? (
          <div className="detail__lencana">
            {entri.cls ? <Lencana>{namaKelas(entri.cls)}</Lencana> : null}
            {entri.book ? <Lencana gaya="benar">{pesan('kamus.kosakataBuku')}</Lencana> : null}
          </div>
        ) : null}

        <Tombol gaya="kedua" onKlik={() => session.library.toggleSave({ word: entri.simp, py: entri.py, meaning: artiSingkat(entri), asal: 'kamus' })}>
          <Ikon nama={tersimpan ? 'tersimpan' : 'simpan'} />{pesan(tersimpan ? 'kartu.tersimpan' : 'kartu.simpan')}
        </Tombol>

        {huruf.length > 0 ? (
          <Tombol onKlik={() => router.go(alamatLatihan(huruf.map((h) => h.ch).join('')))}><Ikon nama="pensil" />{pesan('kamus.latihMenulis')}</Tombol>
        ) : null}

        <Kartu kelas="detail__arti">
          {entri.idn ? (<><h2 className="detail__label">{pesan('kamus.arti.idn')}</h2><p className="detail__idn">{entri.idn}</p></>) : null}
          {inggris.length > 0 ? (
            <>
              <h2 className="detail__label">{pesan('kamus.arti.en')}</h2>
              <ol className="detail__daftar" lang="en">{inggris.map((d, i) => <li key={i}>{d}</li>)}</ol>
            </>
          ) : null}
        </Kartu>

        {lain.length > 0 ? <Bagian judul={pesan('kamus.bacaanLain')}>{lain.map((e) => <BarisKata key={e.id} entri={e} />)}</Bagian> : null}
        {huruf.length > 0 ? <Bagian judul={pesan('kamus.karakter')}>{huruf.map((h) => <BarisHuruf key={h.ch} info={h} />)}</Bagian> : null}
        {kalimat.length > 0 ? (
          <Bagian judul={pesan('kamus.contohKalimat')}>
            {kalimat.map((k) => <BarisKalimat key={k.id} kalimat={k} speech={session.speech} showPinyin={session.showPinyin} />)}
          </Bagian>
        ) : null}
        {terkait.length > 0 ? <Bagian judul={pesan('kamus.kataDengan', { kata: entri.simp })}>{terkait.map((e) => <BarisKata key={e.id} entri={e} />)}</Bagian> : null}
        </div>
      </TataLetakSatuKolom>
    </TataLetakBertab>
  );
}
