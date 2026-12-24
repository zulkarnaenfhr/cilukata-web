// Nonton: daftar episode Starlight Radio Club, lalu satu episode: pembuka, menonton, soal, dan hasil dengan transkrip.
// Padanan `ListeningHubView` dan `ListeningPlayerView` di iOS, untuk Inggris, Mandarin, dan Jepang.
import { Ikon, PenandaMemuat, TeksFurigana, Tombol } from '@base/components/atoms';
import { TataLetakBertab, TataLetakSatuKolom } from '@base/components/templates';
import { bacaanJepang } from '@base/helper/util/furigana.util';
import { useHalaman, usePemuat, useRouter, useSession } from '@base/hooks';
import { useEffect, useRef, useState } from 'react';
import { Panggung } from './panggung.component';
import {
  AKSEN, bintang, bintangTersimpan, bukti, gambarLatar, muatEpisode, NAMA, pemeran, periksaKetik, simpanBintang, xpNonton,
  type Episode, type Soal,
} from './nonton.data';
import './nonton.page.css';

const acak = <T,>(a: readonly T[]): T[] => [...a].sort(() => Math.random() - 0.5);
const pilihanSoal = (s: Soal): string[] => (s.benar ? acak([s.benar, ...s.salah!]) : s.kecoh ? acak([s.kata!, ...s.kecoh]) : []);

/** Daftar episode. */
export function NontonPage() {
  const session = useSession();
  const router = useRouter();
  const akar = useHalaman<HTMLElement>('Nonton');
  const daftar = usePemuat(() => muatEpisode(session.language), [session.language]);
  const kode = session.voiceLanguage.slice(0, 2);
  const skor = bintangTersimpan();
  return (
    <TataLetakBertab aktif="panggilan" bahasa={session.language}>
      <TataLetakSatuKolom akarRef={akar} kelas="nonton">
        <h1 className="judul judul--besar" tabIndex={-1}>Starlight Radio Club</h1>
        <p className="teks-kedua">Lima sahabat siaran radio sekolah. Tonton tiap episode tanpa subtitle, lalu jawab soalnya.</p>
        {!daftar ? <PenandaMemuat /> : (
          <ul className="nonton__daftar">
            {daftar.map((e) => (
              <li key={e.nomor}>
                <button type="button" className="nonton__kartu" onClick={() => router.go(`/nonton/${e.nomor}`)}>
                  <img src={gambarLatar(e.latar)} alt="" />
                  <span className="nonton__kartu-isi">
                    <span className="nonton__level">Episode {e.nomor} · {e.level}</span>
                    <span className="nonton__judul"><TeksFurigana teks={e.judul} /></span>
                    <span className="teks-kedua">{e.topik}</span>
                    <span className="nonton__bintang" aria-label={`${skor[`${kode}-${e.nomor}`] ?? 0} dari 3 bintang`}>
                      {[1, 2, 3].map((n) => <span key={n} className={n <= (skor[`${kode}-${e.nomor}`] ?? 0) ? 'nyala' : ''}>★</span>)}
                    </span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </TataLetakSatuKolom>
    </TataLetakBertab>
  );
}

/** Satu episode. */
export function TontonPage({ nomor }: { nomor: string }) {
  const session = useSession();
  const daftar = usePemuat(() => muatEpisode(session.language), [session.language]);
  const e = daftar?.find((x) => String(x.nomor) === nomor);
  if (!daftar) return <TataLetakSatuKolom><PenandaMemuat /></TataLetakSatuKolom>;
  if (!e) return <TataLetakSatuKolom tengah><p>Episode tidak ada.</p></TataLetakSatuKolom>;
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
  const tutup = <button type="button" className="nonton__tutup" aria-label="Tutup" onClick={() => { henti(); router.go('/nonton'); }}><Ikon nama="silang" /></button>;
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
        <p className="nonton__redup"><Ikon nama="gelombang" ukuran={16} /> {e.baris.length} adegan · {e.soal.length} soal{inggris ? ' · aksen campuran' : ''}</p>
        <p className="nonton__redup">Tonton dulu tanpa subtitle. Bonus 10 XP kalau kamu tidak menyalakannya sama sekali.</p>
        <details className="nonton__panel"><summary>Intip kosakata sulit</summary>{kosakata}</details>
        <Tombol onKlik={() => { setTahap('tonton'); putarDari(0); }}>Mulai menonton</Tombol>
      </div>
    </main>
  );

  if (tahap === 'tonton') return (
    <main ref={akar} className="nonton-layar">
      <div className="nonton__panggung">{panggung}{tutup}</div>
      <div className="nonton__isi">
        <h1 className="sr-saja" tabIndex={-1}><TeksFurigana teks={e.judul} /></h1>
        <div className="nonton__adegan" role="img" aria-label={`Adegan ${indeks + 1} dari ${e.baris.length}`}>
          {e.baris.map((_, i) => <span key={i} className={i <= indeks ? 'nyala' : ''} />)}
        </div>
        <p className="nonton__siapa"><b>{NAMA[b.siapa]}</b>{inggris ? <span className="nonton__redup"> {AKSEN[b.siapa]}</span> : null}</p>
        <div className="nonton__subtitle" aria-live="polite">
          {subtitle ? <p lang={session.voiceLanguage}><TeksFurigana teks={b.teks} /></p>
            : <p className="nonton__redup"><span className={`nonton__gelombang${bersuara ? ' nyala' : ''}`}><i /><i /><i /><i /></span> Dengarkan baik-baik…</p>}
        </div>
        <div className="nonton__kendali">
          <button type="button" aria-pressed={subtitle} onClick={() => { setSubtitle(!subtitle); if (!subtitle) setPernahSub(true); }}><Ikon nama="daftar" />Subtitle</button>
          <button type="button" onClick={() => lompat(jalan && Date.now() - mulaiBaris.current > 1500 ? 0 : -1)}><Ikon nama="kembali" />Ulangi</button>
          <button type="button" className="nonton__putar" aria-label={jalan ? 'Jeda' : 'Putar'} onClick={() => (jalan ? henti() : putarDari(tamat && indeks === e.baris.length - 1 ? 0 : indeks))}>
            <Ikon nama={jalan ? 'jeda' : 'main'} ukuran={28} />
          </button>
          <button type="button" disabled={indeks === e.baris.length - 1} onClick={() => lompat(1)}><Ikon nama="lompat" />Lanjut</button>
          <button type="button" aria-pressed={pelan} onClick={() => { const p = !pelan; setPelan(p); if (jalan) putarDari(indeks, p); }}><Ikon nama="kura" />Pelan</button>
        </div>
        <Tombol disabled={!tamat} onKlik={mulaiSoal}>Jawab soalnya</Tombol>
        {!tamat ? <p className="nonton__redup nonton__tengah">Terbuka setelah episode selesai ditonton.</p> : null}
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
          <p className="nonton__level">Soal {q + 1} dari {e.soal.length}</p>
          <h1 className="nonton__tanya" tabIndex={-1}>{isian ? (soal.kecoh ? 'Kata apa yang kamu dengar?' : 'Ketik bagian yang hilang.') : <TeksFurigana teks={soal.tanya!} />}</h1>
          {bs ? (
            <>
              <div className="nonton__ulang">
                <button type="button" onClick={() => dengarBukti(false)}><Ikon nama="speaker" ukuran={16} />Dengar</button>
                <button type="button" onClick={() => dengarBukti(true)}><Ikon nama="kura" ukuran={16} />Pelan</button>
              </div>
              <p className="nonton__kalimat" lang={session.voiceLanguage}>{NAMA[bs.siapa]}: “<TeksFurigana teks={kalimat} />”</p>
            </>
          ) : null}
          {ketikIsian ? (
            <>
              <input className="nonton__ketik" aria-label="Bagian yang hilang" value={ketik} disabled={tuntas} autoCapitalize="none" autoComplete="off" spellCheck={false}
                placeholder={`${soal.kata!.split(' ').length} kata`} onChange={(x) => setKetik(x.target.value)} onKeyDown={(x) => { if (x.key === 'Enter' && ketik.trim()) periksa(); }} />
              {meleset && !tuntas ? <p className="nonton__petunjuk">Petunjuk: {soal.kata!.split(' ').map((k) => k[0] + ' _'.repeat(k.length - 1)).join('   ')}</p> : null}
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
                  {hasil === 'tepat' ? (meleset ? 'Nah, ketahuan!' : 'Tepat.') : hasil === 'ejaan' ? 'Kena! Cek ejaannya.' : hasil === 'ulang' ? 'Hampir.' : 'Belum kena. Lihat di atas.'}
                </p>
                <p>{hasil === 'ulang' ? 'Dengar lagi bagian ini, lalu coba sekali lagi.' : <TeksFurigana teks={soal.kenapa} />}</p>
              </div>
              <button type="button" className="nonton__bulat" aria-label="Dengar lagi bagian ini" onClick={() => dengarBukti(false)}><Ikon nama="ulang" /></button>
            </div>
          ) : null}
          {tuntas ? <Tombol onKlik={berikut}>{q + 1 < e.soal.length ? 'Lanjut' : 'Lihat hasil'}</Tombol>
            : <Tombol disabled={ketikIsian ? !ketik.trim() : !dipilih} onKlik={periksa}>Periksa</Tombol>}
        </div>
      </main>
    );
  }

  const n = bintang(benar, e.soal.length);
  return (
    <main ref={akar} className="nonton-layar">
      <div className="nonton__panggung">{panggung}{tutup}</div>
      <div className="nonton__isi">
        <p className="nonton__bintang nonton__bintang--besar nonton__tengah" aria-label={`${n} dari 3 bintang`}>{[1, 2, 3].map((k) => <span key={k} className={k <= n ? 'nyala' : ''}>★</span>)}</p>
        <h1 className="nonton__judul-besar nonton__tengah" tabIndex={-1}>{n === 3 ? 'Semua ketahuan!' : n === 2 ? 'Telingamu jeli.' : 'Dengar sekali lagi?'}</h1>
        <p className="nonton__tengah">{benar} dari {e.soal.length} benar di percobaan pertama · +{xpNonton(benar, pernahSub)} XP{pernahSub ? '' : ' (termasuk bonus tanpa subtitle)'}</p>
        <div className="nonton__tombol-dua">
          <Tombol gaya="kedua" onKlik={() => { setTamat(false); setTahap('tonton'); putarDari(0); }}>Tonton lagi</Tombol>
          <Tombol onKlik={() => router.go('/nonton')}>Selesai</Tombol>
        </div>
        <details className="nonton__panel" open><summary>Transkrip</summary>
          <ol className="nonton__transkrip">
            {e.baris.map((x, i) => (
              <li key={i}>
                <button type="button" onClick={() => putar(i, i, undefined, false)}>
                  <b>{NAMA[x.siapa]}</b><span lang={session.voiceLanguage}><TeksFurigana teks={x.teks} /></span><span className="teks-kedua">{x.arti}</span>
                </button>
              </li>
            ))}
          </ol>
        </details>
        <details className="nonton__panel"><summary>Kosakata</summary>{kosakata}</details>
      </div>
    </main>
  );
}
