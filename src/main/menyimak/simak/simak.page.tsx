// Pemutar satu percakapan (`/menyimak/:id`): para pembicara digambar sebagai tokoh yang bergantian bicara. Teksnya
// tersembunyi dulu supaya telinga yang bekerja; sesudah selesai ada tes dengar dan latihan tirukan.
import { LatarDesa, PenandaMemuat, TeksFurigana, TokohPanggilan, Tombol, type NamaLatar, type RupaTokoh } from '@base/components/atoms';
import { LayarPesan, Sakelar, TombolKembali } from '@base/components/molecules';
import { TataLetakSatuKolom } from '@base/components/templates';
import { languageInfo } from '@base/entity/app-language.model';
import type { Course } from '@base/entity/course.model';
import { pesan } from '@base/helper/message/id.message';
import { label } from '@base/helper/message/label.message';
import { gayaVar } from '@base/helper/util/css.util';
import { perkiraanBaca } from '@base/helper/util/kalimat.util';
import { daftarCerita, type CeritaSimak } from '@base/helper/util/menyimak.util';
import { suaraPembicara } from '@base/helper/util/suara.util';
import { useHalaman, usePemuat, useRouter, useSession, useTunda } from '@base/hooks';
import { useEffect, useRef, useState } from 'react';
import { TesDengar } from '../../panggilan/layar/tes-dengar.component';
import { Tirukan } from './tirukan.component';
import '../menyimak.page.css';

const LATAR: readonly NamaLatar[] = ['taman', 'kedai', 'kelas', 'kota', 'pustaka'];

/** Rupa tokoh menurut urutan bicara dan jenis suaranya. */
function rupa(nama: string, urutan: number): RupaTokoh {
  const hewan = suaraPembicara(nama) === 'w' ? (['kelinci', 'kucing', 'katak'] as const) : (['monyet', 'beruang', 'pinguin'] as const);
  return { nama, hewan: hewan[urutan % 3]! };
}

export function SimakPage({ id }: { id: string }) {
  const session = useSession();
  const course = usePemuat(() => session.course(), [session, session.language, session.modes.mode]);
  if (!course) return <TataLetakSatuKolom><PenandaMemuat /></TataLetakSatuKolom>;
  return <Cari course={course} id={id} />;
}

function Cari({ course, id }: { course: Course; id: string }) {
  const router = useRouter();
  const [semua] = useState(() => daftarCerita(course));
  const nomor = semua.findIndex((c) => c.id === id);
  const akar = useHalaman<HTMLElement>(nomor < 0 ? pesan('simak.tidakAda') : label(semua[nomor]!.judul));
  if (nomor < 0) {
    return (
      <TataLetakSatuKolom akarRef={akar} tengah>
        <LayarPesan judul={pesan('simak.tidakAda')} isi="" suasana="berpikir">
          <Tombol onKlik={() => router.go('/menyimak')}>{pesan('simak.keDaftar')}</Tombol>
        </LayarPesan>
      </TataLetakSatuKolom>
    );
  }
  return (
    <TataLetakSatuKolom akarRef={akar} kelas="simak berlembar">
      <Pemutar key={id} nomor={nomor + 1} total={semua.length} cerita={semua[nomor]!} latar={LATAR[nomor % LATAR.length]!} berikut={semua[nomor + 1]?.id} />
    </TataLetakSatuKolom>
  );
}

function Pemutar({ cerita, latar, berikut, nomor, total }: { cerita: CeritaSimak; latar: NamaLatar; berikut?: string; nomor: number; total: number }) {
  const session = useSession();
  const router = useRouter();
  const tunda = useTunda();
  const info = languageInfo(session.language);
  const [aktif, setAktif] = useState<number | null>(null);
  /** Sudah pernah diputar sampai habis. */
  const [tuntas, setTuntas] = useState(false);
  const [pelan, setPelan] = useState(false);
  const [teks, setTeks] = useState(false);
  const [arti, setArti] = useState(false);
  /** Nomor putaran: pemberitahuan suara dari putaran lama diabaikan. */
  const ke = useRef(0);
  const pembicara = [...new Set(cerita.baris.map((b) => b.speaker))];

  const henti = (): void => {
    ke.current++;
    session.speech.stop();
    setAktif(null);
  };
  useEffect(() => () => { ke.current++; session.speech.stop(); }, [session]);

  /** Membunyikan baris ke-`i`; `terus` melanjutkan ke baris berikutnya sampai habis. */
  const putar = (i: number, terus: boolean): void => {
    const b = cerita.baris[i];
    const nomor = ++ke.current;
    if (!b) {
      setAktif(null);
      setTuntas(true);
      session.progress.catatSimak(cerita.id);
      return;
    }
    setAktif(i);
    const usai = (): void => {
      if (ke.current !== nomor) return;
      if (terus) putar(i + 1, true);
      else { ke.current++; setAktif(null); }
    };
    session.speech.speak(b.hz, { pelan, bahasa: info.voiceLanguage, suara: `${info.voiceLanguage.slice(0, 2)}-${suaraPembicara(b.speaker)}`, selesai: usai });
    tunda(perkiraanBaca(b.hz, info.isEnglish), usai);
  };

  const didengar = cerita.baris.map((b) => ({ hz: b.hz, py: b.py, id: b.id }));
  return (
    <>
      <div className="simak__panggung">
        <LatarDesa tempat={latar} />
        <div className="atas"><TombolKembali bulat cadangan={() => router.go('/menyimak')} /><span className="pil">{pesan('simak.nomor', { n: nomor, total })}</span></div>
        {pembicara.map((nama, i) => {
          const bicara = aktif !== null && cerita.baris[aktif]!.speaker === nama;
          return (
            <figure key={nama} className="simak__tokoh" data-bicara={bicara ? 'ya' : 'tidak'}>
              <span className="gelombang" aria-hidden="true">{[0, 1, 2, 3, 4].map((n) => <i key={n} style={gayaVar({ '--n': String(n) })} />)}</span>
              <TokohPanggilan tokoh={rupa(nama, i)} ukuran={pembicara.length > 2 ? 92 : 124} hiasan bicara={bicara} mendengar={aktif !== null && !bicara} />
              <figcaption lang={info.voiceLanguage}>{nama}</figcaption>
            </figure>
          );
        })}
      </div>
      <div className="lembar">
      <h1 className="simak__judul" tabIndex={-1}>{label(cerita.judul)}</h1>
      <div className="simak__alat">
        {aktif === null
          ? <Tombol onKlik={() => putar(0, true)}>{pesan(tuntas ? 'simak.lagi' : 'simak.putar')}</Tombol>
          : <Tombol gaya="kedua" onKlik={henti}>{pesan('simak.henti')}</Tombol>}
        <Sakelar nama={pesan('panggilan.ulangPelan')} aktif={pelan} onUbah={() => setPelan(!pelan)} />
        <Sakelar nama={pesan('simak.teks')} aktif={teks} onUbah={() => setTeks(!teks)} />
        <Sakelar nama={pesan('dialog.arti')} aktif={arti} onUbah={() => setArti(!arti)} />
      </div>
      {tuntas ? (
        <>
          <TesDengar didengar={didengar} bahasa={info.voiceLanguage} tampilPinyin={session.showPinyin} onDengar={(hz, lambat) => {
            const i = cerita.baris.findIndex((b) => b.hz === hz);
            session.speech.speak(hz, { pelan: lambat, bahasa: info.voiceLanguage, suara: `${info.voiceLanguage.slice(0, 2)}-${suaraPembicara(cerita.baris[i]!.speaker)}` });
          }} />
          {berikut ? <Tombol gaya="kedua" onKlik={() => router.go(`/menyimak/${encodeURIComponent(berikut)}`)}>{pesan('simak.berikut')}</Tombol> : null}
        </>
      ) : null}
      <ol className="simak__baris">
        {cerita.baris.map((b, i) => (
          <li key={i} data-aktif={aktif === i ? 'ya' : 'tidak'}>
            <button type="button" className="simak__ucapan" aria-label={pesan('simak.putarBaris', { n: i + 1, nama: b.speaker })} onClick={() => putar(i, false)}>
              <span className="simak__nama">{b.speaker}</span>
              {teks
                ? <span className="hanzi" lang={info.voiceLanguage}><TeksFurigana teks={b.hz} /></span>
                : <span className="simak__tutup" aria-hidden="true" style={gayaVar({ '--lebar': `${Math.min(92, 20 + b.hz.length * 2)}%` })} />}
              {teks && session.showPinyin && b.py ? <span className="teks-kedua">{b.py}</span> : null}
              {arti ? <span className="teks-kedua">{b.id}</span> : null}
            </button>
            {tuntas ? <Tirukan contoh={() => putar(i, false)} /> : null}
          </li>
        ))}
      </ol>
      </div>
    </>
  );
}
