// Nonton: daftar episode Starlight Radio Club, lalu satu episode: pembuka, menonton, soal, dan hasil dengan transkrip.
// Padanan `ListeningHubView` dan `ListeningPlayerView` di iOS, untuk Inggris, Mandarin, dan Jepang.
import { FotoHewan, Ikon, PenandaMemuat, TeksFurigana, Tombol, TokohDesa } from '@base/components/atoms';
import { KepalaGambar } from '@base/components/molecules';
import { TataLetakBertab, TataLetakSatuKolom } from '@base/components/templates';
import { pesan } from '@base/helper/message/id.message';
import { bacaanJepang } from '@base/helper/util/furigana.util';
import { useHalaman, usePemuat, useRouter, useSession } from '@base/hooks';
import { useEffect, useRef, useState } from 'react';
import { Panggung } from './panggung.component';
import {
  aksenTokoh, bintang, bintangTersimpan, bukti, muatEpisode, namaTokoh, pemeran, periksaKetik, simpanBintang, xpNonton,
  type Episode, type Soal,
} from './nonton.data';
import './nonton.page.css';

const acak = <T,>(a: readonly T[]): T[] => [...a].sort(() => Math.random() - 0.5);
const pilihanSoal = (s: Soal): string[] => (s.benar ? acak([s.benar, ...s.salah!]) : s.kecoh ? acak([s.kata!, ...s.kecoh]) : []);

/** Foto di baris episode, bergantian. */
const WARGA = ['kucing', 'kelinci', 'beruang', 'kura', 'monyet', 'pipit'] as const;

/** Daftar episode. */
export function NontonPage() {
  const session = useSession();
  const router = useRouter();
  const akar = useHalaman<HTMLElement>(pesan('nonton.judulTab'));
  const daftar = usePemuat(() => muatEpisode(session.language), [session.language, session.tampilan.bahasa]);
  const kode = session.voiceLanguage.slice(0, 2);
  const skor = bintangTersimpan();
  return (
    <TataLetakBertab aktif="panggilan" bahasa={session.language}>
      <TataLetakSatuKolom akarRef={akar} kelas="nonton berlembar">
        <KepalaGambar tempat="bioskop" tinggi={300}>
          <TokohDesa nama="pinguin" ukuran={108} />
          <span className="nonton__layar-putih">Starlight Radio Club{daftar ? <span>{pesan('nonton.cerita', { n: daftar.length })}</span> : null}</span>
        </KepalaGambar>
        <div className="lembar">
        <h1 className="sr-saja" tabIndex={-1}>Starlight Radio Club</h1>
        {!daftar ? <PenandaMemuat /> : (
          <ul className="nonton__daftar">
            {daftar.map((e, i) => (
              <li key={e.nomor}>
                <button type="button" className="nonton__kartu" onClick={() => router.go(`/nonton/${e.nomor}`)}>
                  <FotoHewan nama={WARGA[i % WARGA.length]!} ukuran={58} />
                  <span className="nonton__kartu-isi">
                    <span className="nonton__judul"><TeksFurigana teks={e.judul} /></span>
                    <span className="teks-kedua">{e.level} · {e.topik}</span>
                    <span className="nonton__bintang" aria-label={pesan('nonton.bintang', { n: skor[`${kode}-${e.nomor}`] ?? 0 })}>
                      {[1, 2, 3].map((n) => <span key={n} className={n <= (skor[`${kode}-${e.nomor}`] ?? 0) ? 'nyala' : ''}>★</span>)}
                    </span>
                  </span>
                  <Ikon nama="main" ukuran={18} />
                </button>
              </li>
            ))}
          </ul>
        )}
        </div>
      </TataLetakSatuKolom>
    </TataLetakBertab>
  );
}

/** Satu episode. */
export function TontonPage({ nomor }: { nomor: string }) {
  const session = useSession();
  const daftar = usePemuat(() => muatEpisode(session.language), [session.language, session.tampilan.bahasa]);
  const e = daftar?.find((x) => String(x.nomor) === nomor);
  if (!daftar) return <TataLetakSatuKolom><PenandaMemuat /></TataLetakSatuKolom>;
  if (!e) return <TataLetakSatuKolom tengah><p>{pesan('nonton.tidakAda')}</p></TataLetakSatuKolom>;
  return <Tonton key={`${session.language}-${e.nomor}`} e={e} />;
}

type Hasil = 'tepat' | 'ejaan' | 'ulang' | 'kalah';

function Tonton({ e }: { e: Episode }) {
  const session = useSession();
  const router = useRouter();
  const akar = useHalaman<HTMLElement>(e.judul.replace(/\[[^\]]*\]/g, ''));
  const jepang = session.language === 'japanese';
  const inggris = session.language === 'english';
  const kode = session.voiceLanguage.slice(0, 2);
  const cast = pemeran(e);

  const [tahap, setTahap] = useState<'buka' | 'tonton' | 'soal' | 'hasil'>('buka');
  const [indeks, setIndeks] = useState(0);
  const [bicara, setBicara] = useState<string | null>(null);
  const [bersuara, setBersuara] = useState(false);
  const [jalan, setJalan] = useState(false);
  const [tamat, setTamat] = useState(false);
  const [pelan, setPelan] = useState(false);
  const [subtitle, setSubtitle] = useState(false);
  const [pernahSub, setPernahSub] = useState(false);
  const token = useRef(0);
  const mulaiBaris = useRef(0);

  // Soal
  const [q, setQ] = useState(0);
  const [pilihan, setPilihan] = useState<string[][]>(() => e.soal.map(pilihanSoal));
  const [dipilih, setDipilih] = useState<string | null>(null);
  const [coret, setCoret] = useState<string[]>([]);
  const [ketik, setKetik] = useState('');
  const [meleset, setMeleset] = useState(false);
  const [hasil, setHasil] = useState<Hasil | null>(null);
  const [benar, setBenar] = useState(0);
  const qKini = useRef(0);
  qKini.current = q;

  const henti = (): void => { token.current++; setJalan(false); setBersuara(false); session.speech.stop(); };
  useEffect(() => () => { token.current++; session.speech.stop(); }, [session]);

  /** Memutar baris `dari` sampai `sampai`, lalu `usai`. */
  const putar = (dari: number, sampai: number, usai?: () => void, lambat = pelan): void => {
    token.current++;
    const milik = token.current;
    setJalan(true);
    const ucap = (i: number): void => {
      const b = e.baris[i]!;
      setIndeks(i); setBicara(b.siapa); setBersuara(true);
      mulaiBaris.current = Date.now();
      let sudah = false;
      const selesai = (): void => {
        if (sudah || milik !== token.current) return;
        sudah = true;
        setBersuara(false);
        setTimeout(() => {
          if (milik !== token.current) return;
          if (i < sampai) ucap(i + 1);
          else { setJalan(false); usai?.(); }
        }, 400);
      };
      session.speech.speak(jepang ? bacaanJepang(b.teks) : b.teks, { bahasa: session.voiceLanguage, santai: true, suara: `${kode}-${b.siapa}`, pelan: lambat, selesai });
      // Browser tanpa mesin suara tidak pernah memberi tahu selesai: lanjut setelah perkiraan lama bacaan.
      if (!session.speech.supported) setTimeout(selesai, 1500 + b.teks.length * 60);
    };
    ucap(dari);
  };
  const putarDari = (i: number, lambat = pelan): void => putar(i, e.baris.length - 1, () => setTamat(true), lambat);
  const lompat = (d: number): void => putarDari(Math.min(e.baris.length - 1, Math.max(0, indeks + d)));
  const gambarLebar = (): void => { henti(); setBicara(null); };

  const soal = e.soal[q]!;
  const isian = soal.baris !== undefined;
  const ketikIsian = isian && !soal.kecoh;
  const tuntas = hasil !== null && hasil !== 'ulang';
  const dengarBukti = (lambat = false): void => { const [a, b] = bukti(soal); putar(a, b, undefined, lambat); };

  const siapkan = (n: number): void => {
    setDipilih(null); setCoret([]); setKetik(''); setMeleset(false); setHasil(null);
    const s = e.soal[n]!;
    if (s.baris !== undefined) putar(s.baris, s.baris, undefined, false); else gambarLebar();
  };
  const mulaiSoal = (): void => { henti(); setPelan(false); setQ(0); setBenar(0); setPilihan(e.soal.map(pilihanSoal)); setTahap('soal'); siapkan(0); };

  const periksa = (): void => {
    if (tuntas) return;
    const putusan = ketikIsian ? periksaKetik(ketik, soal.kata!) : dipilih === (soal.benar ?? soal.kata) ? 'tepat' : 'salah';
    if (putusan !== 'salah') {
      if (!meleset) setBenar((n) => n + 1);
      setHasil(putusan); session.sound.play('correct');
      return;
    }
    session.sound.play('wrong');
    setHasil(ketikIsian && meleset ? 'kalah' : 'ulang');
    setMeleset(true);
    if (dipilih) { setCoret((c) => [...c, dipilih]); setDipilih(null); }
    const milik = q;
    setTimeout(() => { if (milik === qKini.current) dengarBukti(); }, 700);
  };
  const berikut = (): void => {
    if (q + 1 < e.soal.length) { setQ(q + 1); siapkan(q + 1); return; }
    gambarLebar();
    session.progress.addXP(xpNonton(benar, pernahSub));
    simpanBintang(`${kode}-${e.nomor}`, bintang(benar, e.soal.length));
    session.sound.play('complete');
    setTahap('hasil');
  };

  const b = e.baris[indeks]!;
  const tutup = <button type="button" className="nonton__tutup" aria-label={pesan('umum.tutup')} onClick={() => { henti(); router.go('/nonton'); }}><Ikon nama="silang" /></button>;
  const raut = bicara ? e.baris[indeks]!.raut : 'biasa';
  const panggung = <Panggung latar={e.latar} pemeran={cast} bicara={bicara} raut={raut} bersuara={bersuara} />;
  const kosakata = (
    <ul className="nonton__kosakata">
      {e.kosakata.map(([k, a]) => (
        <li key={k}>
          <button type="button" onClick={() => session.speech.speak(jepang ? bacaanJepang(k) : k.replace(/\s*\(.*\)$/, ''), { bahasa: session.voiceLanguage })}>
            <Ikon nama="speaker" ukuran={16} /><span><b><TeksFurigana teks={k} /></b><span className="teks-kedua">{a}</span></span>
          </button>
        </li>
      ))}
    </ul>
  );

  if (tahap === 'buka') return (
    <main ref={akar} className="nonton-layar">
      <div className="nonton__panggung">{panggung}{tutup}</div>
      <div className="nonton__isi">
        <p className="nonton__level">Episode {e.nomor} · {e.level}</p>
        <h1 className="nonton__judul-besar" tabIndex={-1}><TeksFurigana teks={e.judul} /></h1>
        <p>{e.ringkas}</p>
        <p className="nonton__redup"><Ikon nama="gelombang" ukuran={16} /> {pesan('nonton.jumlah', { adegan: e.baris.length, soal: e.soal.length })}{inggris ? ` · ${pesan('nonton.aksenCampuran')}` : ''}</p>
        <p className="nonton__redup">{pesan('nonton.bonus')}</p>
        <details className="nonton__panel"><summary>{pesan('nonton.intip')}</summary>{kosakata}</details>
        <Tombol onKlik={() => { setTahap('tonton'); putarDari(0); }}>{pesan('nonton.mulai')}</Tombol>
      </div>
    </main>
  );

  if (tahap === 'tonton') return (
    <main ref={akar} className="nonton-layar">
      <div className="nonton__panggung">{panggung}{tutup}</div>
      <div className="nonton__isi">
        <h1 className="sr-saja" tabIndex={-1}><TeksFurigana teks={e.judul} /></h1>
        <div className="nonton__adegan" role="img" aria-label={pesan('nonton.adegan', { i: indeks + 1, n: e.baris.length })}>
          {e.baris.map((_, i) => <span key={i} className={i <= indeks ? 'nyala' : ''} />)}
        </div>
        <p className="nonton__siapa"><b>{namaTokoh(b.siapa)}</b>{inggris ? <span className="nonton__redup"> {aksenTokoh(b.siapa)}</span> : null}</p>
        <div className="nonton__subtitle" aria-live="polite">
          {subtitle ? <p lang={session.voiceLanguage}><TeksFurigana teks={b.teks} /></p>
            : <p className="nonton__redup"><span className={`nonton__gelombang${bersuara ? ' nyala' : ''}`}><i /><i /><i /><i /></span> {pesan('nonton.dengarkan')}</p>}
        </div>
        <div className="nonton__kendali">
          <button type="button" aria-pressed={subtitle} onClick={() => { setSubtitle(!subtitle); if (!subtitle) setPernahSub(true); }}><Ikon nama="daftar" />Subtitle</button>
          <button type="button" onClick={() => lompat(jalan && Date.now() - mulaiBaris.current > 1500 ? 0 : -1)}><Ikon nama="kembali" />{pesan('nonton.ulangi')}</button>
          <button type="button" className="nonton__putar" aria-label={pesan(jalan ? 'nonton.jeda' : 'nonton.putar')} onClick={() => (jalan ? henti() : putarDari(tamat && indeks === e.baris.length - 1 ? 0 : indeks))}>
            <Ikon nama={jalan ? 'jeda' : 'main'} ukuran={28} />
          </button>
          <button type="button" disabled={indeks === e.baris.length - 1} onClick={() => lompat(1)}><Ikon nama="lompat" />{pesan('nonton.lompat')}</button>
          <button type="button" aria-pressed={pelan} onClick={() => { const p = !pelan; setPelan(p); if (jalan) putarDari(indeks, p); }}><Ikon nama="kura" />{pesan('suara.pelan')}</button>
        </div>
        <Tombol disabled={!tamat} onKlik={mulaiSoal}>{pesan('nonton.jawab')}</Tombol>
        {!tamat ? <p className="nonton__redup nonton__tengah">{pesan('nonton.terkunci')}</p> : null}
      </div>
    </main>
  );

  if (tahap === 'soal') {
    const bs = isian ? e.baris[soal.baris!]! : null;
    const kalimat = bs ? (tuntas ? bs.teks : bs.teks.replace(soal.kata!, '＿＿＿')) : '';
    const baik = hasil === 'tepat' || hasil === 'ejaan';
    return (
      <main ref={akar} className="nonton-layar">
        <div className="nonton__atas">{tutup}<div className="nonton__batang"><span style={{ width: `${((q + (tuntas ? 1 : 0)) / e.soal.length) * 100}%` }} /></div></div>
        <div className="nonton__panggung nonton__panggung--kecil">{panggung}</div>
        <div className="nonton__isi">
          <p className="nonton__level">{pesan('nonton.soalKe', { i: q + 1, n: e.soal.length })}</p>
          <h1 className="nonton__tanya" tabIndex={-1}>{isian ? pesan(soal.kecoh ? 'nonton.kataApa' : 'nonton.ketik') : <TeksFurigana teks={soal.tanya!} />}</h1>
          {bs ? (
            <>
              <div className="nonton__ulang">
                <button type="button" onClick={() => dengarBukti(false)}><Ikon nama="speaker" ukuran={16} />{pesan('nonton.dengar')}</button>
                <button type="button" onClick={() => dengarBukti(true)}><Ikon nama="kura" ukuran={16} />{pesan('suara.pelan')}</button>
              </div>
              <p className="nonton__kalimat" lang={session.voiceLanguage}>{namaTokoh(bs.siapa)}: “<TeksFurigana teks={kalimat} />”</p>
            </>
          ) : null}
          {ketikIsian ? (
            <>
              <input className="nonton__ketik" aria-label={pesan('nonton.hilang')} value={ketik} disabled={tuntas} autoCapitalize="none" autoComplete="off" spellCheck={false}
                placeholder={pesan(soal.kata!.includes(' ') ? 'nonton.jumlahKata' : 'nonton.satuKata', { n: soal.kata!.split(' ').length })} onChange={(x) => setKetik(x.target.value)} onKeyDown={(x) => { if (x.key === 'Enter' && ketik.trim()) periksa(); }} />
              {meleset && !tuntas ? <p className="nonton__petunjuk">{pesan('nonton.petunjuk', { huruf: soal.kata!.split(' ').map((k) => k[0] + ' _'.repeat(k.length - 1)).join('   ') })}</p> : null}
            </>
          ) : (
            <ul className="nonton__pilihan">
              {pilihan[q]!.map((o) => {
                const kunci = soal.benar ?? soal.kata;
                const keadaan = tuntas ? (o === kunci ? 'benar' : 'mati') : coret.includes(o) ? 'coret' : dipilih === o ? 'pilih' : '';
                return (
                  <li key={o}>
                    <button type="button" className={`nonton__opsi ${keadaan}`} disabled={tuntas || coret.includes(o)} aria-pressed={dipilih === o}
                      onClick={() => { setDipilih(o); if (hasil === 'ulang') setHasil(null); }} lang={session.voiceLanguage}>
                      <TeksFurigana teks={o} />
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
        <div className={`nonton__kaki${hasil ? ' ada' : ''}`}>
          {hasil ? (
            <div className="nonton__umpan" role="status">
              <div>
                <p className={`nonton__putusan ${baik ? 'baik' : 'buruk'}`}>
                  {pesan(hasil === 'tepat' ? (meleset ? 'nonton.ketahuan' : 'nonton.tepat') : hasil === 'ejaan' ? 'nonton.ejaan' : hasil === 'ulang' ? 'nonton.hampir' : 'nonton.belum')}
                </p>
                <p>{hasil === 'ulang' ? pesan('nonton.cobaLagi') : <TeksFurigana teks={soal.kenapa} />}</p>
              </div>
              <button type="button" className="nonton__bulat" aria-label={pesan('nonton.dengarLagi')} onClick={() => dengarBukti(false)}><Ikon nama="ulang" /></button>
            </div>
          ) : null}
          {tuntas ? <Tombol onKlik={berikut}>{pesan(q + 1 < e.soal.length ? 'nonton.lompat' : 'nonton.hasil')}</Tombol>
            : <Tombol disabled={ketikIsian ? !ketik.trim() : !dipilih} onKlik={periksa}>{pesan('nonton.periksa')}</Tombol>}
        </div>
      </main>
    );
  }

  const n = bintang(benar, e.soal.length);
  return (
    <main ref={akar} className="nonton-layar">
      <div className="nonton__panggung">{panggung}{tutup}</div>
      <div className="nonton__isi">
        <p className="nonton__bintang nonton__bintang--besar nonton__tengah" aria-label={pesan('nonton.bintang', { n })}>{[1, 2, 3].map((k) => <span key={k} className={k <= n ? 'nyala' : ''}>★</span>)}</p>
        <h1 className="nonton__judul-besar nonton__tengah" tabIndex={-1}>{pesan(n === 3 ? 'nonton.nilai.tiga' : n === 2 ? 'nonton.nilai.dua' : 'nonton.nilai.kurang')}</h1>
        <p className="nonton__tengah">{pesan('nonton.skor', { benar, total: e.soal.length, xp: xpNonton(benar, pernahSub) })}{pernahSub ? '' : ` ${pesan('nonton.skorBonus')}`}</p>
        <div className="nonton__tombol-dua">
          <Tombol gaya="kedua" onKlik={() => { setTamat(false); setTahap('tonton'); putarDari(0); }}>{pesan('nonton.tontonLagi')}</Tombol>
          <Tombol onKlik={() => router.go('/nonton')}>{pesan('nonton.selesai')}</Tombol>
        </div>
        <details className="nonton__panel" open><summary>{pesan('nonton.transkrip')}</summary>
          <ol className="nonton__transkrip">
            {e.baris.map((x, i) => (
              <li key={i}>
                <button type="button" onClick={() => putar(i, i, undefined, false)}>
                  <b>{namaTokoh(x.siapa)}</b><span lang={session.voiceLanguage}><TeksFurigana teks={x.teks} /></span>{x.arti ? <span className="teks-kedua">{x.arti}</span> : null}
                </button>
              </li>
            ))}
          </ol>
        </details>
        <details className="nonton__panel"><summary>{pesan('nonton.kosakata')}</summary>{kosakata}</details>
      </div>
    </main>
  );
}
