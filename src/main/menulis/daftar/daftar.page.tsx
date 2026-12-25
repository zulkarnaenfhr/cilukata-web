// Tab Menulis: aksara tiap unit kursus beserta tingkat penguasaannya, lanjutkan latihan, dan latihan dari aksara yang
// diketik sendiri (Hanzi untuk Mandarin, kana dan kanji untuk Jepang). Padanan `WritingHubView` di iOS.
import { KepalaGambar } from '@base/components/molecules';
import { label } from '@base/helper/message/label.message';
import { BatangKemajuan, Ikon, PenandaMemuat, Tombol, TokohDesa } from '@base/components/atoms';
import { TataLetakBertab, TataLetakSatuKolom } from '@base/components/templates';
import { warnaUnit } from '@base/helper/constants/tema.constants';
import { pesan, type KunciPesan } from '@base/helper/message/id.message';
import { alamatLatihan, alamatTulis } from '@base/helper/util/alamat-kamus.util';
import { gayaVar } from '@base/helper/util/css.util';
import { adaAksara, adaHanzi, hurufTulis } from '@base/helper/util/teks.util';
import { useHalaman, useLangganan, usePemuat, useRouter, useSession } from '@base/hooks';
import { resolveMenulis, type DataMenulis } from '@resolver/menulis.resolver';
import { bisaDilatih, type UnitTulis } from '@service/writing-curriculum.service';
import { useState, type FormEvent } from 'react';
import './daftar.page.css';

/** Aksara tiap unit ditampilkan dan dilatih per kelompok sekecil ini supaya anak tidak kewalahan. */
const PER_KELOMPOK = 5;

/** Halaman daftar latihan menulis. */
export function DaftarTulisPage() {
  const session = useSession();
  useLangganan(session.progress);
  const data = usePemuat(() => resolveMenulis(session), [session, session.language, session.modes.mode]);
  if (!data) return <TataLetakBertab aktif="menulis"><PenandaMemuat /></TataLetakBertab>;
  return <DaftarIsi data={data} />;
}

/** Keadaan satu aksara: kunci teks legendanya. */
type Keadaan = 'belum' | 'pernah' | 'kuasai';
const LEGENDA: readonly Keadaan[] = ['belum', 'pernah', 'kuasai'];
const teksKeadaan = (k: Keadaan): string => pesan(`tulis.legenda.${k}` as KunciPesan);

/** Isi tab Menulis. */
function DaftarIsi({ data }: { data: DataMenulis }) {
  const session = useSession();
  const router = useRouter();
  const library = session.library;
  useLangganan(library);
  const akar = useHalaman<HTMLElement>(pesan('tulis.judul'));
  const semua = data.unit.flatMap((u) => u.chars);
  const kuasai = library.jumlahDikuasai(semua);
  const lanjut = semua.filter((c) => !library.dikuasai(c)).slice(0, PER_KELOMPOK);

  if (session.language === 'english') {
    return (
      <TataLetakBertab aktif="menulis" bahasa={session.language}>
        <TataLetakSatuKolom tengah akarRef={akar}>
          <h1 tabIndex={-1}>{pesan('tulis.judul')}</h1>
          <p>{pesan('tulis.khusus')}</p>
        </TataLetakSatuKolom>
      </TataLetakBertab>
    );
  }

  return (
    <TataLetakBertab aktif="menulis">
      <TataLetakSatuKolom akarRef={akar} kelas="tulis berlembar">
        <KepalaGambar tempat="kebun"><TokohDesa nama="katak" ukuran={140} /></KepalaGambar>
        <div className="lembar">
        <h1 className="judul judul--besar" tabIndex={-1}>{pesan(session.language === 'japanese' ? 'tulis.kepalaJepang' : 'tulis.kepala')}</h1>
        <p className="teks-kedua">{pesan('tulis.dikuasai', { n: kuasai, total: semua.length })}</p>
        <BatangKemajuan nilai={kuasai / Math.max(1, semua.length)} label={pesan('tulis.dikuasai', { n: kuasai, total: semua.length })} />
        {lanjut.length > 0 ? (
          <Tombol onKlik={() => router.go(alamatLatihan(lanjut.join('')))}>
            <Ikon nama="pensil" />{pesan('tulis.lanjutkan', { huruf: lanjut.join('') })}
          </Tombol>
        ) : null}
        <ul className="tulis__legenda">
          {LEGENDA.map((k) => <li key={k}><span className={`tulis__contoh tulis__contoh--${k}`} aria-hidden="true" />{teksKeadaan(k)}</li>)}
        </ul>
        <LatihBebas berdata={data.berdata} />
        {data.unit.map((u) => <Unit key={u.id} unit={u} />)}
        </div>
      </TataLetakSatuKolom>
    </TataLetakBertab>
  );
}

/** Latihan dari aksara yang diketik sendiri: Hanzi (Mandarin) atau kana dan kanji (Jepang). */
function LatihBebas({ berdata }: { berdata: ReadonlySet<string> }) {
  const session = useSession();
  const router = useRouter();
  const [teks, setTeks] = useState('');
  const [ditolak, setDitolak] = useState(false);
  const jepang = session.language === 'japanese';
  const ada = jepang ? adaAksara : adaHanzi;

  const latih = (e: FormEvent): void => {
    e.preventDefault();
    if (!ada(teks)) return;
    const aksara = bisaDilatih(teks, berdata, ada);
    if (aksara.length === 0) { setDitolak(true); return; }
    // Semua huruf ikut dikirim supaya sesinya bisa memberi tahu mana yang dilewati (mis. ー).
    router.go(alamatLatihan(hurufTulis(teks)));
  };

  return (
    <form className="tulis__bebas" onSubmit={latih}>
      <div className="tulis__baris">
        <input
          className="tulis__isian hanzi" lang={session.voiceLanguage} type="text" value={teks}
          placeholder={pesan(jepang ? 'tulis.isian.contohJepang' : 'tulis.isian.contoh')}
          aria-label={pesan(jepang ? 'tulis.isian.labelJepang' : 'tulis.isian.label')} autoComplete="off"
          onChange={(e) => { setTeks(e.target.value); setDitolak(false); }}
        />
        <button type="submit" className="btn btn--kedua btn--kecil" disabled={!ada(teks)}>{pesan('tulis.isian.latih')}</button>
      </div>
      <div role="alert">{ditolak ? <p className="tulis__tolak">{pesan('tulis.isian.tolak')}</p> : null}</div>
    </form>
  );
}

/** Kotak-kotak aksara satu unit: kelompok yang sedang dipelajari, atau semuanya bila diminta. */
function Unit({ unit }: { unit: UnitTulis }) {
  const session = useSession();
  const router = useRouter();
  const library = session.library;
  const belum = unit.chars.filter((c) => !library.dikuasai(c));
  const [semua, setSemua] = useState(false);
  // Kelompoknya tetap (urutan materi); yang dipakai adalah kelompok pertama yang belum dikuasai semua.
  const jumlahKelompok = Math.ceil(unit.chars.length / PER_KELOMPOK);
  const ke = belum.length > 0 ? Math.floor(unit.chars.indexOf(belum[0]!) / PER_KELOMPOK) : 0;
  const kelompok = unit.chars.slice(ke * PER_KELOMPOK, (ke + 1) * PER_KELOMPOK);
  return (
    <section className="tulis__unit" style={gayaVar({ '--warna-unit': warnaUnit(unit.indeks) })}>
      <div className="tulis__kepala">
        <div>
          <p className="tulis__label">{label(unit.title)}</p>
          <h2 className="tulis__sub">{label(unit.subtitle)}</h2>
        </div>
        <span className="tulis__hitung">{unit.chars.length - belum.length}/{unit.chars.length}</span>
        <button
          type="button" className="tulis__main" aria-label={pesan('tulis.unit.latih', { unit: label(unit.title) })} disabled={belum.length === 0}
          onClick={() => router.go(alamatLatihan(kelompok.filter((c) => !library.dikuasai(c)).join('')))}
        >
          <Ikon nama="main" ukuran={16} />
        </button>
      </div>
      {jumlahKelompok > 1 && !semua ? <p className="tulis__kelompok">{pesan('tulis.kelompok', { n: ke + 1, total: jumlahKelompok })}</p> : null}
      <ul className="tulis__kisi">
        {(semua ? unit.chars : kelompok).map((c) => {
          const k: Keadaan = library.dikuasai(c) ? 'kuasai' : library.status(c) ? 'pernah' : 'belum';
          return (
            <li key={c}>
              <a className={`tulis__huruf tulis__huruf--${k} hanzi`} lang={session.voiceLanguage} href={`#${alamatTulis(c)}`} aria-label={pesan('tulis.kotak', { huruf: c, status: teksKeadaan(k) })}>{c}</a>
            </li>
          );
        })}
      </ul>
      {jumlahKelompok > 1 ? (
        <button type="button" className="tulis__semua" aria-expanded={semua} onClick={() => setSemua(!semua)}>
          {semua ? pesan('tulis.sedikit') : pesan('tulis.semua', { n: unit.chars.length })}
        </button>
      ) : null}
    </section>
  );
}
