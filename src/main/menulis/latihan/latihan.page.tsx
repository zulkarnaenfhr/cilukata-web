// Sesi terpandu untuk beberapa aksara: lihat, jiplak, lalu dari ingatan, satu per satu. Padanan `WritingSessionView` di
// iOS; layarnya penuh (tanpa navigasi bawah).
import { BatangKemajuan, Ikon, PenandaMemuat, Tombol, TokohDesa } from '@base/components/atoms';
import { AnimasiGoresan, HasilTulis, PapanTulis, TombolSuara } from '@base/components/molecules';
import { TataLetakSatuKolom } from '@base/components/templates';
import { artiSingkat } from '@base/entity/kamus.model';
import { pesan } from '@base/helper/message/id.message';
import { useHalaman, usePemuat, useRouter, useSession } from '@base/hooks';
import { resolveLatihan, type BahanTulis } from '@resolver/menulis.resolver';
import { hurufTulis } from '@base/helper/util/teks.util';
import { ContentFilter } from '@service/content-filter.service';
import { useEffect, useState } from 'react';
import '../huruf/huruf.page.css';
import './latihan.page.css';

/** Sisi papan dalam px. */
const UKURAN = 300;
/** Urutan tahap tiap aksara. */
const TAHAP = ['lihat', 'jiplak', 'ingatan'] as const;

/** Halaman sesi latihan untuk aksara di `huruf`. */
export function LatihanPage({ huruf }: { huruf: string }) {
  const session = useSession();
  const data = usePemuat(() => resolveLatihan(session, huruf), [session, huruf]);
  if (!data) return <PenandaMemuat />;
  // Huruf yang diminta tetapi tidak punya data goresan. Aksara yang disembunyikan di Mode Anak tidak disebut ulang.
  const dilewati = [...new Set(hurufTulis(huruf))]
    .filter((c) => !data.some((b) => b.ch === c) && !(session.modes.restricted && ContentFilter.hasTrigger(c)));
  return <Sesi bahan={data} dilewati={dilewati} />;
}

/** Jalannya sesi. */
function Sesi({ bahan, dilewati }: { bahan: BahanTulis[]; dilewati: readonly string[] }) {
  const session = useSession();
  const router = useRouter();
  const akar = useHalaman<HTMLElement>(pesan('tulis.sesi.judul'));
  const [nomor, setNomor] = useState(0);
  const [tahap, setTahap] = useState(0);
  const [salah, setSalah] = useState<number | null>(null);
  const [semuaSalah, setSemuaSalah] = useState(0);
  const [tamat, setTamat] = useState(false);
  const kini = bahan[nomor];
  const jenis = TAHAP[tahap]!;
  const bacaan = kini?.entri?.py ?? kini?.info.py;
  const arti = kini?.entri ? artiSingkat(kini.entri) : kini?.info.def;

  // Aksara baru dibacakan sekali.
  useEffect(() => { if (kini) session.speech.speakAuto(kini.ch); }, [kini, session]);
  useEffect(() => () => session.speech.stop(), [session]);

  const tutup = (): void => router.go('/menulis');
  const nilai = tamat ? 1 : (nomor * TAHAP.length + tahap + (salah !== null ? 1 : 0)) / Math.max(1, bahan.length * TAHAP.length);

  /** Satu papan selesai ditulis. */
  const selesai = (n: number): void => {
    session.sound.play('correct');
    session.library.recordWriting(kini!.ch, jenis, n);
    session.progress.recordStudy();
    setSalah(n);
    setSemuaSalah((s) => s + n);
  };

  /** Maju ke tahap atau aksara berikutnya. */
  const maju = (): void => {
    setSalah(null);
    if (tahap + 1 < TAHAP.length) { setTahap(tahap + 1); return; }
    if (nomor + 1 < bahan.length) { setNomor(nomor + 1); setTahap(0); return; }
    session.sound.play('complete');
    setTamat(true);
  };

  const catatan = dilewati.length ? <p className="teks-kedua latihan__dilewati" role="status">{pesan('tulis.sesi.dilewati', { huruf: dilewati.join(' ') })}</p> : null;

  if (!kini) {
    return (
      <TataLetakSatuKolom tengah akarRef={akar}>
        <h1 tabIndex={-1}>{pesan('tulis.sesi.judul')}</h1>
        <p>{pesan('tulis.sesi.kosong')}</p>
        {catatan}
        <Tombol gaya="kedua" onKlik={tutup}>{pesan('umum.tutup')}</Tombol>
      </TataLetakSatuKolom>
    );
  }

  const tombol = jenis === 'lihat' ? 'tulis.sesi.siap' : jenis === 'jiplak' ? 'tulis.sesi.lanjut'
    : nomor + 1 < bahan.length ? 'tulis.sesi.berikut' : 'tulis.sesi.selesai';
  return (
    <TataLetakSatuKolom akarRef={akar} kelas="latihan">
      <div className="latihan__atas">
        <button type="button" className="latihan__tutup" aria-label={pesan('tulis.sesi.tutup')} onClick={tutup}><Ikon nama="silang" ukuran={20} /></button>
        <BatangKemajuan nilai={nilai} label={pesan('tulis.sesi.judul')} />
      </div>
      {catatan}
      {tamat ? (
        <div className="latihan__tamat">
          <TokohDesa nama="panda" ukuran={144} />
          <h1 className="judul judul--besar" tabIndex={-1}>{pesan('tulis.sesi.tamat')}</h1>
          <p className="latihan__aksara hanzi" lang={session.voiceLanguage}>{bahan.map((b) => b.ch).join('')}</p>
          <p className="teks-kedua">{semuaSalah === 0 ? pesan('tulis.sesi.semuaTepat') : pesan('tulis.sesi.meleset', { n: semuaSalah })}</p>
          <Tombol onKlik={tutup}>{pesan('umum.tutup')}</Tombol>
        </div>
      ) : (
        <>
          <h1 className="judul" tabIndex={-1}>{pesan(`tulis.sesi.${jenis}`)}</h1>
          <div className="latih__info">
            <TombolSuara speech={session.speech} teks={kini.ch} ukuran={44} bahasa={session.voiceLanguage} />
            <div>
              {bacaan ? <p className="latih__py">{bacaan}</p> : null}
              {arti ? <p className="teks-kedua latih__arti">{arti}</p> : null}
            </div>
            <span className="latih__jumlah">{pesan('tulis.sesi.nomor', { ke: nomor + 1, total: bahan.length })}</span>
          </div>
          <div className="latih__papan">
            {jenis === 'lihat'
              ? <AnimasiGoresan key={kini.ch} ch={kini.ch} data={kini.goresan} ukuran={UKURAN} />
              : <PapanTulis key={`${kini.ch}-${jenis}`} ch={kini.ch} data={kini.goresan} mode={jenis} ukuran={UKURAN} onSelesai={selesai} />}
          </div>
          <div className="latihan__bawah">
            {salah !== null ? <HasilTulis salah={salah} /> : null}
            <Tombol disabled={jenis !== 'lihat' && salah === null} onKlik={maju}>{pesan(tombol)}</Tombol>
          </div>
        </>
      )}
    </TataLetakSatuKolom>
  );
}
