// Soal bicara: pelajar mengucapkan kalimat, pengenalan ucapan browser menulisnya, lalu `SpeechGrader` menilai
// kemiripan BUNYI-nya. Hanya tampil di Mode Dewasa dan bila browser punya pengenalan ucapan (aturannya di
// `speech-policy.service.ts`). Bila izin mikrofon ditolak, soal dilewati tanpa merugikan skor (`lewatiBicara`).
// Tanpa pengenalan (pelajaran yang seluruh soal nilainya hilang, jadi memakai soal asli), soal hanya dibacakan keras
// tanpa nilai. Tidak ada jalur mengetik jawaban.
import { Ikon, TeksMarkdown } from '@base/components/atoms';
import { TombolMik } from '@base/components/molecules';
import { KartuSoal } from '@base/components/organisms';
import { languageInfo } from '@base/entity/app-language.model';
import type { SesiDengar } from '@base/entity/speech-port.model';
import { pesan, type KunciPesan } from '@base/helper/message/id.message';
import { correctAnswerText } from '@service/grading.service';
import { nilaiJepang } from '@service/japanese-grader.service';
import { SpeechGrader } from '@service/speech-grader.service';
import { useEffect, useRef, useState } from 'react';
import { useLaporDraf } from './lapor-draf.hook';
import { Petunjuk } from './soal-umum.component';
import type { PropsSoal } from './soal.model';

/** Keadaan soal bicara. */
type Fase = 'diam' | 'merekam' | 'selesai';

/** Soal bicara. Memilih tampilan menilai atau tampilan bacaan keras sesuai kemampuan browser saat soal muncul. */
export function BicaraSoal(props: PropsSoal) {
  // Diputuskan sekali saat soal muncul: bila izin ditolak di tengah jalan, tampilan tidak berganti.
  // `speakingOff` sudah memuat aturan Mode Anak (selalu mati), pilihan pelajar, dan ada tidaknya pengenalan ucapan.
  const [bisaDinilai] = useState(() => !props.session.speakingOff);
  return bisaDinilai ? <BicaraDinilai {...props} /> : <BicaraBacaan {...props} />;
}

/** Bagian atas yang sama: petunjuk, kartu kalimat, dan keterangan. */
function IsiSoal({ soal, session }: Pick<PropsSoal, 'soal' | 'session'>) {
  return (
    <>
      <Petunjuk teks={soal.prompt ?? pesan('bicara.petunjuk')} />
      {soal.question ? <KartuSoal speech={session.speech} showPinyin={session.showPinyin} teks={soal.question} sub={soal.questionSub} audio={soal.audio ?? soal.question} /> : null}
      {soal.body ? <p className="teks-kedua"><TeksMarkdown teks={soal.body} /></p> : null}
    </>
  );
}

/** Tampilan tanpa penilaian: bacakan keras lalu lanjut; dihitung benar. */
function BicaraBacaan({ soal, session, ubahDraf }: PropsSoal) {
  useLaporDraf(ubahDraf, { siap: true, benar: true, jawabanBenar: '' });
  return (
    <div className="soal">
      <IsiSoal soal={soal} session={session} />
      <p className="bicara__catatan" role="status">{pesan('bicara.catatan')}</p>
    </div>
  );
}

/** Tampilan yang menilai ucapan lewat mikrofon. */
function BicaraDinilai({ soal, session, ubahDraf, diperiksa, lewatiBicara }: PropsSoal) {
  const [fase, setFase] = useState<Fase>('diam');
  const [sementara, setSementara] = useState('');
  const [terdengar, setTerdengar] = useState('');
  const [lulus, setLulus] = useState(false);
  const [keterangan, setKeterangan] = useState<KunciPesan | null>(null);
  const sesi = useRef<SesiDengar | null>(null);
  const hidup = useRef(true);
  const target = soal.question ?? '';

  // Soal dilepas: mikrofon dimatikan dan hasil yang datang terlambat dibuang.
  useEffect(() => () => { hidup.current = false; sesi.current?.cancel(); }, []);

  // Draf: bisa diperiksa hanya setelah ada ucapan yang terdengar.
  useLaporDraf(ubahDraf, { siap: terdengar !== '', benar: lulus, jawabanBenar: correctAnswerText(soal) });

  /** Mulai mendengarkan. Bacaan komputer dihentikan dulu supaya tidak ikut terdengar. */
  const mulai = (): void => {
    session.speech.stop();
    setTerdengar('');
    setLulus(false);
    setSementara('');
    setKeterangan(null);
    setFase('merekam');
    const s = session.recognizer.listen(languageInfo(session.language).speechLocale, (t) => { if (hidup.current) setSementara(t); });
    sesi.current = s;
    void s.hasil.then((h) => {
      if (!hidup.current || sesi.current !== s) return;
      sesi.current = null;
      setFase('selesai');
      if (h.status === 'ok' && session.language === 'japanese') {
        // Jepang: dibandingkan per bunyi dengan tulisan, bacaan kana, romaji, dan cara tulis lain.
        const nilai = nilaiJepang(h.heard, [target, ...(soal.questionSub?.split(' · ') ?? []), ...(soal.accept ?? [])]);
        setTerdengar(nilai.terbaik);
        setLulus(nilai.lulus);
      } else if (h.status === 'ok') {
        const penilai = new SpeechGrader(session.pinyinTable);
        setTerdengar(penilai.best(h.heard, [target]) ?? h.heard[0] ?? '');
        setLulus(session.judge(h.heard, target));
      } else if (h.status === 'tidakAda') setKeterangan('bicara.tidakAda');
      else if (h.status === 'ditolak') { setKeterangan('bicara.ditolak'); lewatiBicara?.(); }
      else if (h.status === 'galat') setKeterangan('bicara.galat');
    });
  };

  /** Satu tombol: mulai, atau selesai bicara bila sedang mendengarkan. */
  const ketuk = (): void => {
    if (fase === 'merekam') sesi.current?.stop();
    else mulai();
  };

  return (
    <div className="soal">
      <IsiSoal soal={soal} session={session} />
      <div className="bicara">
        <TombolMik merekam={fase === 'merekam'} sudahBicara={fase === 'selesai'} disabled={diperiksa} onKlik={ketuk} />
        <div className="bicara__hasil" role="status" aria-live="polite">
          {fase === 'merekam' ? <p className="bicara__sementara hanzi">{sementara || pesan('bicara.mendengarkan')}</p> : null}
          {fase !== 'merekam' && terdengar !== '' ? (
            <p className={`bicara__terdengar${lulus ? ' bicara__terdengar--lulus' : ''}`}>
              <Ikon nama={lulus ? 'periksa' : 'sasaran'} ukuran={20} />
              <span className="hanzi">{pesan('bicara.terdengar', { teks: terdengar })}</span>
            </p>
          ) : null}
          {keterangan ? <p className="bicara__keterangan">{pesan(keterangan)}</p> : null}
        </div>
        <p className="bicara__privasi">{pesan('bicara.privasi')}</p>
      </div>
    </div>
  );
}
