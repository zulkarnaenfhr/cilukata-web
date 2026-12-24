// Pilihan ganda dan soal dengar. Opsi pertama di data adalah jawaban benar; urutannya diacak saat tampil.
import { OpsiJawaban, TombolSuara, type KeadaanOpsi } from '@base/components/molecules';
import { KartuSoal } from '@base/components/organisms';
import { pesan } from '@base/helper/message/id.message';
import { perkiraanBaca } from '@base/helper/util/kalimat.util';
import { adaAksara } from '@base/helper/util/teks.util';
import { useTunda } from '@base/hooks';
import { correctAnswerText, isCorrectChoice } from '@service/grading.service';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useLaporDraf } from './lapor-draf.hook';
import { Penyiar } from './penyiar.component';
import { Petunjuk } from './soal-umum.component';
import type { PropsSoal } from './soal.model';

/** Satu opsi yang sudah diacak. */
interface Opsi {
  teks: string;
  sub?: string;
  audio?: string;
  benar: boolean;
}

/** Tampilan pilihan ganda atau dengar. */
export function PilihanSoal({ soal, session, ubahDraf, diperiksa }: PropsSoal) {
  const dengar = soal.type === 'listen';
  const dataOpsi = soal.options ?? [];
  // Urutan diacak sekali saat soal muncul (komponen dibuat baru tiap soal).
  const [opsi] = useState<Opsi[]>(() => session.shuffle(dataOpsi.map((teks, i) => ({ teks, sub: soal.optionsSub?.[i], audio: soal.optionsAudio?.[i], benar: isCorrectChoice(soal, teks) }))));
  const [terpilih, setTerpilih] = useState<number | null>(null);
  const [bicara, setBicara] = useState(false);
  const tunda = useTunda();
  const putaran = useRef(0);
  /** Pemberitahuan selesai milik ucapan terakhir dari tombol. */
  const selesaiKini = useRef<() => void>(() => {});
  /** Menyalakan penyiar; mengembalikan pemberitahuan selesai untuk ucapan ini. */
  const mulaiBicara = (): (() => void) => {
    const nomor = ++putaran.current;
    const usai = (): void => { if (putaran.current === nomor) setBicara(false); };
    setBicara(true);
    tunda(perkiraanBaca(soal.audio ?? '', session.language === 'english'), usai);
    return usai;
  };
  const jawabanBenar = useMemo(() => correctAnswerText(soal), [soal]);
  useLaporDraf(ubahDraf, { siap: terpilih !== null, benar: terpilih !== null && opsi[terpilih]!.benar, jawabanBenar });

  // Soal dengar langsung dibacakan sebentar setelah muncul (setelah ketukan "Lanjut", jadi diizinkan browser).
  useEffect(() => {
    if (!dengar || !soal.audio) return;
    const id = window.setTimeout(() => session.speech.speakAuto(soal.audio!, undefined, mulaiBicara()), 400);
    return () => window.clearTimeout(id);
  }, [dengar, soal.audio, session]);

  // Empat opsi pendek ditata dua kolom dan lebih tinggi, seperti di iOS.
  const rapat = dataOpsi.length === 4 && dataOpsi.every((t) => [...t].length <= 6);

  const pilih = (i: number): void => {
    if (diperiksa) return;
    setTerpilih(i);
    // Ketuk opsi membacakannya (audio khusus, atau Hanzi) agar pelajar terbiasa dengan bunyinya.
    const o = opsi[i]!;
    if (o.audio) session.speech.speakAuto(o.audio);
    else if (adaAksara(o.teks)) session.speech.speakAuto(o.teks);
  };

  /** Keadaan tampilan satu opsi menurut pilihan dan hasil pemeriksaan. */
  const keadaan = (o: Opsi, i: number): KeadaanOpsi => {
    if (!diperiksa) return terpilih === i ? 'terpilih' : 'normal';
    if (o.benar) return 'benar';
    return terpilih === i ? 'salah' : 'nonaktif';
  };

  return (
    <div className="soal">
      <Petunjuk teks={soal.prompt ?? pesan(dengar ? 'pilihan.petunjukDengar' : 'pilihan.petunjuk')} />
      {dengar ? (
        <>
          <Penyiar bicara={bicara} />
          <div className="dengar">
            {[false, true].map((pelan) => (
              <TombolSuara
                key={String(pelan)} speech={session.speech} teks={soal.audio ?? ''} ukuran={pelan ? 60 : 96} pelan={pelan}
                sebelum={() => { selesaiKini.current = mulaiBicara(); }} selesai={() => selesaiKini.current()}
              />
            ))}
          </div>
          {session.voiceMissing ? <p className="dengar__catatan" role="status">{pesan('pilihan.tanpaSuara')}</p> : null}
          {soal.question ? <KartuSoal speech={session.speech} showPinyin={session.showPinyin} teks={soal.question} sub={soal.questionSub} /> : null}
        </>
      ) : soal.question ? (
        <KartuSoal speech={session.speech} showPinyin={session.showPinyin} teks={soal.question} sub={soal.questionSub} audio={soal.audio} besar />
      ) : null}
      <ul className={`opsi-daftar${rapat ? ' opsi-daftar--dua' : ''}`} aria-label={pesan('pilihan.daftar')}>
        {opsi.map((o, i) => {
          const k = keadaan(o, i);
          const hz = adaAksara(o.teks);
          return (
            <li key={i}>
              <OpsiJawaban
                teks={o.teks} sub={session.showPinyin ? o.sub : undefined} keadaan={k}
                kelas={rapat ? 'opsi--tinggi' : undefined} kelasTeks={hz ? 'opsi__hz hanzi' : undefined}
                tanda={diperiksa && k === 'benar' ? 'periksa' : diperiksa && k === 'salah' ? 'silang' : 'kosong'}
                srTeks={diperiksa && k === 'benar' ? pesan('soal.benar') : diperiksa && k === 'salah' ? pesan('soal.salah') : undefined}
                ditekan={terpilih === i} disabled={diperiksa} onKlik={() => pilih(i)}
              />
            </li>
          );
        })}
      </ul>
    </div>
  );
}
