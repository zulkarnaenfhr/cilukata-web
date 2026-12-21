// Ketik bacaan (materi Jepang): pelajar mengetik kana atau romaji dari tulisan yang tampil. Jawaban dinilai menurut
// bunyinya (`cocokKetikan`), jadi ejaan romaji yang lazim dan katakana juga diterima.
import { KartuSoal } from '@base/components/organisms';
import { pesan } from '@base/helper/message/id.message';
import { cocokKetikan } from '@base/helper/util/kana.util.mjs';
import { correctAnswerText } from '@service/grading.service';
import { useState } from 'react';
import { useLaporDraf } from './lapor-draf.hook';
import { Petunjuk } from './soal-umum.component';
import type { PropsSoal } from './soal.model';

/** Tampilan soal ketik. */
export function KetikSoal({ soal, session, ubahDraf, diperiksa }: PropsSoal) {
  const [isian, setIsian] = useState('');
  useLaporDraf(ubahDraf, { siap: isian.trim() !== '', benar: cocokKetikan(isian, soal.answer ?? []), jawabanBenar: correctAnswerText(soal) });
  return (
    <div className="soal">
      <Petunjuk teks={soal.prompt ?? pesan('ketik.label')} />
      {soal.question ? <KartuSoal speech={session.speech} showPinyin={session.showPinyin} teks={soal.question} sub={soal.questionSub} audio={soal.audio} besar /> : null}
      <input
        className="ketik__isian" type="text" lang="ja" value={isian} disabled={diperiksa}
        aria-label={pesan('ketik.label')} placeholder={pesan('ketik.contoh')}
        autoComplete="off" autoCapitalize="none" autoCorrect="off" spellCheck={false}
        onChange={(e) => setIsian(e.target.value)}
      />
    </div>
  );
}
