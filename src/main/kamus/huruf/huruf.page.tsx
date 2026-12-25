// Halaman detail satu aksara: animasi urutan goresan, bacaan, arti, radikal, komponen, asal-usul, dan kata yang
// memuatnya. Padanan `HanziDetailView` di iOS.
import { Ikon, Kartu, PenandaMemuat, Tombol, TokohDesa } from '@base/components/atoms';
import { AnimasiGoresan, BarisKata, TombolKembali, TombolSuara, KepalaGambar } from '@base/components/molecules';
import { TataLetakBertab, TataLetakSatuKolom } from '@base/components/templates';
import { komponenHuruf, type InfoHuruf } from '@base/entity/kamus.model';
import { PESAN, pesan, type KunciPesan } from '@base/helper/message/id.message';
import { alamatHuruf, alamatLatihan } from '@base/helper/util/alamat-kamus.util';
import { useHalaman, usePemuat, useRouter, useSession } from '@base/hooks';
import { resolveHuruf, type DataHuruf } from '@resolver/huruf.resolver';
import { KamusTidakAda } from '../tidak-ada.component';
import '../kata/kata.page.css';
import './huruf.page.css';

/** Kalimat asal-usul aksara (jenis, pembawa makna, dan pembawa bunyi), atau kosong. */
export function asalUsul(info: InfoHuruf): string {
  const jenis = `kamus.asal.${info.etype}`;
  return [
    jenis in PESAN ? pesan(jenis as KunciPesan) : '',
    info.semantic ? pesan('kamus.asal.makna', { huruf: info.semantic }) : '',
    info.phonetic ? pesan('kamus.asal.bunyi', { huruf: info.phonetic }) : '',
  ].filter(Boolean).join(' · ');
}

/** Halaman detail aksara. */
export function HurufPage({ ch }: { ch: string }) {
  const session = useSession();
  const hasil = usePemuat(() => resolveHuruf(session, ch), [session, ch]);
  if (!hasil) return <TataLetakBertab aktif="kamus"><PenandaMemuat /></TataLetakBertab>;
  return hasil.data ? <HurufIsi data={hasil.data} /> : <KamusTidakAda />;
}

/** Kotak kecil satu aksara: tautan bila punya halaman sendiri. */
function Keping({ ch, bisaDibuka }: { ch: string; bisaDibuka: boolean }) {
  return bisaDibuka
    ? <a className="keping hanzi" lang="zh-CN" href={`#${alamatHuruf(ch)}`}>{ch}</a>
    : <span className="keping keping--mati hanzi" lang="zh-CN">{ch}</span>;
}

/** Isi detail aksara. */
function HurufIsi({ data }: { data: DataHuruf }) {
  const { info, goresan, entri, kata, bisaDibuka } = data;
  const session = useSession();
  const router = useRouter();
  const akar = useHalaman<HTMLElement>(info.ch);
  const komponen = komponenHuruf(info);
  const asal = asalUsul(info);

  return (
    <TataLetakBertab aktif="kamus">
      <TataLetakSatuKolom akarRef={akar} kelas="detail berlembar">
        <KepalaGambar tempat="pustaka" tinggi={300} kembali={<TombolKembali bulat cadangan={() => router.go('/kamus')} />} pil={pesan('kamus.judul')}><TokohDesa nama="beruang" ukuran={170} /></KepalaGambar>
        <div className="lembar">
        <h1 className="sr-saja" tabIndex={-1}>{info.ch}</h1>
        <div className="huruf__atas">
          <AnimasiGoresan key={info.ch} ch={info.ch} data={goresan} ukuran={170} />
          <div className="huruf__ringkas">
            <p className="detail__py">{info.py || entri?.py}</p>
            {entri?.idn ? <p className="huruf__idn">{entri.idn}</p> : null}
            {info.def ? <p className="teks-kedua" lang="en">{info.def}</p> : null}
            <TombolSuara speech={session.speech} teks={info.ch} ukuran={48} bahasa="zh-CN" />
          </div>
        </div>

        <Kartu kelas="detail__arti">
          <dl className="huruf__fakta">
            <div><dt>{pesan('kamus.jumlahGoresan')}</dt><dd>{info.strokeCount}</dd></div>
            {info.radical ? <div><dt>{pesan('kamus.radikal')}</dt><dd><Keping ch={info.radical} bisaDibuka={bisaDibuka.has(info.radical)} /></dd></div> : null}
            {komponen.length > 0 ? (
              <div><dt>{pesan('kamus.komponen')}</dt><dd>{komponen.map((c, i) => <Keping key={i} ch={c} bisaDibuka={bisaDibuka.has(c)} />)}</dd></div>
            ) : null}
            {asal ? <div><dt>{pesan('kamus.asal')}</dt><dd>{asal}</dd></div> : null}
          </dl>
          {info.ehint ? <p className="huruf__petunjuk" lang="en">{info.ehint}</p> : null}
        </Kartu>

        <Tombol onKlik={() => router.go(alamatLatihan(info.ch))}><Ikon nama="pensil" />{pesan('kamus.latihMenulisHuruf', { huruf: info.ch })}</Tombol>

        {entri ? <BarisKata entri={entri} /> : null}
        {kata.length > 0 ? (
          <section className="detail__bagian">
            <h2 className="judul">{pesan('kamus.kataDengan', { kata: info.ch })}</h2>
            {kata.map((e) => <BarisKata key={e.id} entri={e} />)}
          </section>
        ) : null}
        </div>
      </TataLetakSatuKolom>
    </TataLetakBertab>
  );
}
