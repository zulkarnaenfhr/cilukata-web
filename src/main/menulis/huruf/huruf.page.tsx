// Latihan satu aksara, bebas memilih tahap: lihat, jiplak, atau dari ingatan. Padanan `CharacterWritingView` di iOS.
import { PenandaMemuat, Tombol, TokohDesa } from '@base/components/atoms';
import { AnimasiGoresan, HasilTulis, PapanTulis, TombolKembali, TombolSuara } from '@base/components/molecules';
import { TataLetakBertab, TataLetakSatuKolom } from '@base/components/templates';
import { artiSingkat } from '@base/entity/kamus.model';
import { pesan } from '@base/helper/message/id.message';
import { useHalaman, usePemuat, useRouter, useSession } from '@base/hooks';
import { resolveLatihan, type BahanTulis } from '@resolver/menulis.resolver';
import type { ModeTulis } from '@service/library-store.service';
import { useState } from 'react';
import './huruf.page.css';

/** Sisi papan menulis dalam px (mengecil di layar sempit). */
export const UKURAN_PAPAN = 300;

/** Halaman latihan satu aksara. */
export function TulisHurufPage({ ch }: { ch: string }) {
  const session = useSession();
  const data = usePemuat(() => resolveLatihan(session, ch), [session, ch]);
  if (!data) return <TataLetakBertab aktif="menulis"><PenandaMemuat /></TataLetakBertab>;
  return data.length === 1 && data[0]!.ch === ch ? <Latih bahan={data[0]!} /> : <TidakBisa />;
}

/** Aksara tanpa data goresan (atau disembunyikan di Mode Anak). */
function TidakBisa() {
  const session = useSession();
  const router = useRouter();
  const akar = useHalaman<HTMLElement>(pesan('tulis.judul'));
  return (
    <TataLetakBertab aktif="menulis">
      <TataLetakSatuKolom tengah akarRef={akar}>
        <h1 tabIndex={-1}>{pesan('tulis.judul')}</h1>
        <p>{pesan(session.language === 'japanese' ? 'tulis.tanpaData' : 'tulis.sesi.kosong')}</p>
        <Tombol gaya="kedua" onKlik={() => router.go('/menulis')}>{pesan('umum.tutup')}</Tombol>
      </TataLetakSatuKolom>
    </TataLetakBertab>
  );
}

/** Latihan satu aksara. */
function Latih({ bahan }: { bahan: BahanTulis }) {
  const { ch, goresan, info, entri } = bahan;
  const bacaan = entri?.py ?? info.py;
  const arti = entri ? artiSingkat(entri) : info.def;
  const session = useSession();
  const router = useRouter();
  const akar = useHalaman<HTMLElement>(pesan('tulis.judul'));
  const [mode, setMode] = useState<ModeTulis>('jiplak');
  /** Naik tiap "Ulangi" atau ganti tahap, supaya papan dibuat baru. */
  const [percobaan, setPercobaan] = useState(0);
  const [salah, setSalah] = useState<number | null>(null);

  const ulang = (): void => { setSalah(null); setPercobaan((n) => n + 1); };
  const ganti = (t: ModeTulis): void => { setMode(t); ulang(); };
  const selesai = (n: number): void => {
    session.sound.play('correct');
    session.library.recordWriting(ch, mode, n);
    session.progress.recordStudy();
    setSalah(n);
  };

  return (
    <TataLetakSatuKolom akarRef={akar} kelas="latih">
      <div className="latih__bar">
        <TombolKembali bulat cadangan={() => router.go('/menulis')} />
        <span className="pil">{pesan('nav.menulis')}</span>
        <TombolSuara speech={session.speech} teks={ch} ukuran={44} bahasa={session.voiceLanguage} />
      </div>
      <div className="latih__info">
        <h1 className="latih__hz hanzi" tabIndex={-1}>{ch}</h1>
        <div>
          {bacaan ? <p className="latih__py">{bacaan}</p> : null}
          {arti ? <p className="teks-kedua latih__arti">{arti}</p> : null}
        </div>
        <TokohDesa nama="katak" ukuran={68} />
      </div>
      <div className="latih__papan">
        {mode === 'lihat'
          ? <AnimasiGoresan key={percobaan} ch={ch} data={goresan} ukuran={UKURAN_PAPAN} />
          : <PapanTulis key={`${mode}-${percobaan}`} ch={ch} data={goresan} mode={mode} ukuran={UKURAN_PAPAN} onSelesai={selesai} />}
      </div>
      {salah !== null ? <HasilTulis salah={salah} />
        : mode === 'ingatan' ? <p className="teks-kedua latih__petunjuk">{pesan('tulis.petunjuk.ingatan')}</p>
          : mode === 'lihat' ? <p className="teks-kedua latih__petunjuk">{pesan('tulis.jumlahGoresan', { n: info.strokeCount })}</p> : null}
      <div className="latih__bawah">
        {salah !== null ? <Tombol gaya="kedua" onKlik={ulang}>{pesan('tulis.ulangi')}</Tombol>
          : <Tombol gaya="kedua" onKlik={() => ganti(mode === 'lihat' ? 'jiplak' : 'lihat')}>{pesan(mode === 'lihat' ? 'tulis.coba' : 'tulis.contoh')}</Tombol>}
        <Tombol onKlik={() => router.go('/menulis')}>{pesan('tulis.selesaiTombol')}</Tombol>
      </div>
      <Tombol gaya="teks" onKlik={() => ganti(mode === 'ingatan' ? 'jiplak' : 'ingatan')}>{pesan(mode === 'ingatan' ? 'tulis.pakaiBayangan' : 'tulis.dariIngatan')}</Tombol>
    </TataLetakSatuKolom>
  );
}
