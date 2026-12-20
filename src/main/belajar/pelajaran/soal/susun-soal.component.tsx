// Menyusun kalimat dari potongan kata (ubin). Ketuk ubin di bawah untuk memasukkannya ke susunan, ketuk lagi di
// susunan untuk mengeluarkannya. Spasi diabaikan saat menilai (lihat `isCorrectTiles`).
import { SrSaja } from '@base/components/atoms';
import { OpsiJawaban } from '@base/components/molecules';
import { KartuSoal } from '@base/components/organisms';
import { pesan } from '@base/helper/message/id.message';
import { bisaDiucapkan } from '@base/helper/util/teks.util';
import { correctAnswerText, hasCommonHanzi, isCorrectTiles } from '@service/grading.service';
import { useEffect, useMemo, useState } from 'react';
import { useLaporDraf } from './lapor-draf.hook';
import { Petunjuk } from './soal-umum.component';
import type { PropsSoal } from './soal.model';

/** Tampilan soal susun kalimat. */
export function SusunSoal({ soal, session, ubahDraf, diperiksa }: PropsSoal) {
  const inggris = session.language === 'english';
  // Ubin (jawaban + pengecoh) diacak sekali; kata yang sama dua kali tetap dua ubin berbeda lewat nomornya.
  const [ubin] = useState(() => session.shuffle([...(soal.answer ?? []), ...(soal.distractors ?? [])]));
  // Nomor ubin yang sedang ada di area susunan, berurutan.
  const [dipakai, setDipakai] = useState<number[]>([]);
  const teksSusunan = dipakai.map((i) => ubin[i]!);
  const benar = isCorrectTiles(soal, teksSusunan);
  const jawabanBenar = useMemo(() => correctAnswerText(soal), [soal]);
  useLaporDraf(ubahDraf, { siap: dipakai.length > 0, benar, jawabanBenar });

  // Jawaban benar dibacakan sebentar setelah efek suara, supaya telinga mengingat kalimatnya.
  useEffect(() => {
    if (!diperiksa) return;
    const jawaban = soal.answer ?? [];
    const gabung = jawaban.join(jawaban.join('').length > 0 && hasCommonHanzi(jawaban.join('')) ? '' : ' ');
    if (!bisaDiucapkan(gabung, inggris)) return;
    const id = window.setTimeout(() => session.speech.speakAuto(gabung), 550);
    return () => window.clearTimeout(id);
  }, [diperiksa, soal.answer, inggris, session]);

  const masuk = (i: number): void => {
    if (diperiksa || dipakai.includes(i)) return;
    if (bisaDiucapkan(ubin[i]!, inggris)) session.speech.speakAuto(ubin[i]!);
    setDipakai([...dipakai, i]);
  };
  const keluar = (i: number): void => {
    if (diperiksa) return;
    setDipakai(dipakai.filter((x) => x !== i));
  };

  return (
    <div className="soal">
      <Petunjuk teks={soal.prompt ?? pesan('susun.petunjuk')} />
      {soal.question ? <KartuSoal speech={session.speech} showPinyin={session.showPinyin} teks={soal.question} sub={soal.questionSub} audio={soal.audio} /> : null}
      <div className="susun__jawab" role="group" aria-label={pesan('susun.jawab')} aria-live="polite">
        {dipakai.map((i) => (
          <OpsiJawaban
            key={i} teks={ubin[i]!} kelas="ubin hanzi" keadaan={diperiksa ? (benar ? 'benar' : 'salah') : 'normal'}
            label={pesan('susun.keluarkan', { teks: ubin[i]! })} disabled={diperiksa} onKlik={() => keluar(i)}
          />
        ))}
        {diperiksa ? <SrSaja>{pesan(benar ? 'susun.benar' : 'susun.salah')}</SrSaja> : null}
      </div>
      <div className="susun__bank" role="group" aria-label={pesan('susun.bank')}>
        {ubin.map((teks, i) => {
          const hantu = dipakai.includes(i);
          return (
            <OpsiJawaban
              key={i} teks={teks} kelas="ubin hanzi" keadaan={hantu ? 'hantu' : 'normal'}
              disabled={diperiksa || hantu} tersembunyi={hantu} onKlik={() => masuk(i)}
            />
          );
        })}
      </div>
    </div>
  );
}
