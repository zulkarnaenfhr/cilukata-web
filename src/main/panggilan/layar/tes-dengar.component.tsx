// Tes dengar di ringkasan: kalimat tokoh dari panggilan tadi diputar tanpa teks, pelajar memilih artinya.
import { TeksFurigana, Tombol } from '@base/components/atoms';
import { OpsiJawaban, type KeadaanOpsi } from '@base/components/molecules';
import type { Kalimat } from '@base/entity/panggilan.model';
import { pesan } from '@base/helper/message/id.message';
import { useState } from 'react';
import './tes-dengar.component.css';

const MAKS_SOAL = 5;
const JUMLAH_PILIHAN = 3;

const kocok = <T,>(isi: readonly T[]): T[] => [...isi].sort(() => Math.random() - 0.5);

interface Soal {
  kalimat: Kalimat;
  pilihan: string[];
}

/** Soal dari kalimat yang artinya berbeda-beda; kosong bila terlalu sedikit untuk jadi pilihan ganda. */
function susunSoal(didengar: readonly Kalimat[]): Soal[] {
  const unik = [...new Map(didengar.filter((k) => k.id).map((k) => [k.id, k])).values()];
  if (unik.length < JUMLAH_PILIHAN) return [];
  return kocok(unik).slice(0, MAKS_SOAL).map((kalimat) => {
    const lain = kocok(unik.filter((k) => k.id !== kalimat.id)).slice(0, JUMLAH_PILIHAN - 1);
    return { kalimat, pilihan: kocok([kalimat, ...lain].map((k) => k.id)) };
  });
}

/** Pilihan tes dengar. */
export interface PropsTesDengar {
  didengar: readonly Kalimat[];
  /** Kode bahasa kalimat. */
  bahasa: string;
  tampilPinyin: boolean;
  onDengar: (hz: string, pelan?: boolean) => void;
}

/** Tes dengar. */
export function TesDengar({ didengar, bahasa, tampilPinyin, onDengar }: PropsTesDengar) {
  const [soal, setSoal] = useState<Soal[] | null>(null);
  const [nomor, setNomor] = useState(0);
  const [dipilih, setDipilih] = useState<string | null>(null);
  const [benar, setBenar] = useState(0);

  if (!soal) {
    if (susunSoal(didengar).length === 0) return null;
    const mulai = (): void => {
      const baru = susunSoal(didengar);
      setSoal(baru);
      onDengar(baru[0]!.kalimat.hz);
    };
    return <Tombol gaya="kedua" onKlik={mulai}>{pesan('panggilan.tesDengar')}</Tombol>;
  }

  const kini = soal[nomor];
  if (!kini) return <p className="tes-dengar ringkasan__catatan" role="status">{pesan('panggilan.tesHasil', { benar, n: soal.length })}</p>;

  const pilih = (arti: string): void => {
    setDipilih(arti);
    if (arti === kini.kalimat.id) setBenar(benar + 1);
  };
  const lanjut = (): void => {
    setDipilih(null);
    setNomor(nomor + 1);
    const berikut = soal[nomor + 1];
    if (berikut) onDengar(berikut.kalimat.hz);
  };
  const keadaan = (arti: string): KeadaanOpsi => {
    if (dipilih === null) return 'normal';
    if (arti === kini.kalimat.id) return 'benar';
    return arti === dipilih ? 'salah' : 'nonaktif';
  };

  return (
    <section className="tes-dengar">
      <h2 className="judul">{pesan('panggilan.tesSoal', { i: nomor + 1, n: soal.length })}</h2>
      <div className="telepon__ulangan">
        {[false, true].map((pelan) => (
          <Tombol key={String(pelan)} kelas="btn--kecil" gaya="kedua" onKlik={() => onDengar(kini.kalimat.hz, pelan)}>
            {pesan(pelan ? 'panggilan.ulangPelan' : 'panggilan.ulang')}
          </Tombol>
        ))}
      </div>
      {kini.pilihan.map((arti) => {
        const k = keadaan(arti);
        return (
          <OpsiJawaban
            key={arti} teks={arti} keadaan={k} disabled={dipilih !== null} onKlik={() => pilih(arti)}
            tanda={k === 'benar' ? 'periksa' : k === 'salah' ? 'silang' : undefined}
            srTeks={k === 'benar' ? pesan('soal.benar') : k === 'salah' ? pesan('soal.salah') : undefined}
          />
        );
      })}
      {dipilih === null ? null : (
        <div className="tes-dengar__jawaban" role="status">
          <p className="judul">{pesan(dipilih === kini.kalimat.id ? 'soal.benar' : 'soal.salah')}</p>
          <p className="telepon__hz hanzi" lang={bahasa}><TeksFurigana teks={kini.kalimat.hz} /></p>
          {tampilPinyin && kini.kalimat.py ? <p className="telepon__py">{kini.kalimat.py}</p> : null}
          <Tombol onKlik={lanjut}>{pesan('panggilan.lanjut')}</Tombol>
        </div>
      )}
    </section>
  );
}
