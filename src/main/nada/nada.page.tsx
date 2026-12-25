// Latihan nada Mandarin (`/nada`): satu suku kata dibunyikan, pelajar memilih nadanya dari bentuk garisnya.
import { Ikon, PanggungDesa, Peringatan, Tombol, TokohDesa } from '@base/components/atoms';
import { TombolKembali, KepalaGambar, KepalaPelajaran } from '@base/components/molecules';
import { BawahPelajaran, IsiPelajaran, TataLetakBertab, TataLetakPelajaran, TataLetakSatuKolom } from '@base/components/templates';
import { pesan, type KunciPesan } from '@base/helper/message/id.message';
import { useHalaman, useRouter, useSession } from '@base/hooks';
import { useState } from 'react';
import { SOAL_NADA, type SoalNada } from './soal-nada.constant';
import '../belajar/pelajaran/pelajaran.page.css';
import './nada.page.css';

const JUMLAH = 10;
/** Bentuk garis tiap nada di kotak 40 x 40: datar, naik, turun-naik, turun. */
const GARIS = ['M6 10 H34', 'M6 32 L34 8', 'M6 18 Q18 40 24 32 T34 12', 'M6 8 L34 32'];

export function NadaPage() {
  const session = useSession();
  const router = useRouter();
  const akar = useHalaman<HTMLElement>(pesan('nada.judul'));
  const [soal, setSoal] = useState<SoalNada[] | null>(null);
  const [nomor, setNomor] = useState(0);
  const [dipilih, setDipilih] = useState(0);
  const [benar, setBenar] = useState(0);
  const kini = soal?.[nomor];

  const putar = (s: SoalNada, pelan = false): void => session.speech.speak(s.hz, { pelan, bahasa: 'zh-CN', perangkat: true });
  const mulai = (): void => {
    const baru = session.shuffle([...SOAL_NADA]).slice(0, JUMLAH);
    setSoal(baru);
    setNomor(0);
    setDipilih(0);
    setBenar(0);
    putar(baru[0]!);
  };
  const pilih = (n: number): void => {
    setDipilih(n);
    if (n === kini!.nada) setBenar(benar + 1);
  };
  const lanjut = (): void => {
    setDipilih(0);
    setNomor(nomor + 1);
    const berikut = soal![nomor + 1];
    if (berikut) putar(berikut);
    else if (benar > 0) session.progress.addXP(benar);
  };

  if (soal && kini) {
    return (
      <TataLetakPelajaran akarRef={akar} kelas="nada">
        <div className="pel__panggung">
          <PanggungDesa tempat="taman" tinggi={390} kelas="panggung-desa--soal"><TokohDesa nama="pipit" ukuran={190} /></PanggungDesa>
          <KepalaPelajaran nilai={nomor / soal.length} langkah={{ ke: nomor + 1, dari: soal.length }} onTutup={() => setSoal(null)} />
        </div>
        <IsiPelajaran>
          <div className="nada__kepala">
            <h1 className="soal__petunjuk" tabIndex={-1}>{pesan('nada.tanya')}</h1>
            {[false, true].map((pelan) => (
              <button key={String(pelan)} type="button" className="bulat" aria-label={pesan(pelan ? 'panggilan.ulangPelan' : 'panggilan.ulang')} onClick={() => putar(kini, pelan)}>
                <Ikon nama={pelan ? 'kura' : 'speaker'} ukuran={20} />
              </button>
            ))}
          </div>
          {!session.speech.hasVoice('zh-CN') ? <Peringatan>{pesan('nada.tanpaSuara')}</Peringatan> : null}
          <div className="nada__pilihan">
            {GARIS.map((d, i) => {
              const n = i + 1;
              const keadaan = !dipilih ? 'normal' : n === kini.nada ? 'benar' : n === dipilih ? 'salah' : 'normal';
              return (
                <button key={n} type="button" data-keadaan={keadaan} disabled={dipilih !== 0} onClick={() => pilih(n)}>
                  <svg viewBox="0 0 40 40" aria-hidden="true"><path d={d} pathLength={1} /></svg>
                  {pesan(`nada.bentuk.${n}` as KunciPesan)}
                </button>
              );
            })}
          </div>
          {dipilih ? (
            <div className="nada__jawaban" role="status">
              <p className="judul">{pesan(dipilih === kini.nada ? 'soal.benar' : 'soal.salah')}</p>
              <p className="nada__hz hanzi" lang="zh-CN">{kini.hz} <span>{kini.py}</span></p>
            </div>
          ) : null}
        </IsiPelajaran>
        {dipilih ? <BawahPelajaran><Tombol onKlik={lanjut}>{pesan('panggilan.lanjut')}</Tombol></BawahPelajaran> : null}
      </TataLetakPelajaran>
    );
  }

  return (
    <TataLetakBertab aktif="belajar" bahasa={session.language}>
      <TataLetakSatuKolom akarRef={akar} kelas="nada berlembar">
        <KepalaGambar tempat="taman" tinggi={390} kembali={<TombolKembali bulat cadangan={() => router.go('/peta')} />}><TokohDesa nama="pipit" ukuran={190} /></KepalaGambar>
        <div className="lembar">
        <h1 className="judul judul--besar" tabIndex={-1}>{pesan('nada.judul')}</h1>
        {!session.speech.hasVoice('zh-CN') ? <Peringatan>{pesan('nada.tanpaSuara')}</Peringatan> : null}
        {!soal ? (
          <>
            <p className="teks-kedua">{pesan('nada.isi')}</p>
            <Tombol onKlik={mulai}>{pesan('nada.mulai')}</Tombol>
          </>
        ) : (
          <>
            <p className="judul" role="status">{pesan('panggilan.tesHasil', { benar, n: soal.length })}</p>
            <Tombol onKlik={mulai}>{pesan('nada.ulangi')}</Tombol>
          </>
        )}
        </div>
      </TataLetakSatuKolom>
    </TataLetakBertab>
  );
}
