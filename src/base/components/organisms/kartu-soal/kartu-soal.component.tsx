// Kartu putih berisi teks pertanyaan, pinyin (bila diaktifkan), dan tombol suara di sisi kiri.
import { TombolSuara } from '@base/components/molecules';
import type { SpeechPort } from '@base/entity/speech-port.model';
import { adaAksara } from '@base/helper/util/teks.util';
import './kartu-soal.component.css';

/** Pilihan kartu pertanyaan. */
export interface PropsKartuSoal {
  speech: SpeechPort;
  /** Teks pertanyaan. */
  teks: string;
  /** Pinyin atau cara baca di bawahnya. */
  sub?: string;
  /** Tampilkan `sub` (pengaturan pinyin pelajar). */
  showPinyin: boolean;
  /** Teks yang dibacakan tombol suara di sisi kiri kartu (bila ada). */
  audio?: string;
  /** Ukuran besar untuk Hanzi pendek (pilihan ganda). */
  besar?: boolean;
}

/** Kartu pertanyaan. */
export function KartuSoal({ speech, teks, sub, showPinyin, audio, besar }: PropsKartuSoal) {
  const hanzi = adaAksara(teks);
  const jadiBesar = besar && hanzi && [...teks].length <= 6;
  return (
    <div className="kartu-soal">
      {audio ? <TombolSuara speech={speech} teks={audio} ukuran={44} /> : null}
      <div className="kartu-soal__teks">
        <span className={`kartu-soal__isi${hanzi ? ' kartu-soal__isi--hanzi hanzi' : ''}${jadiBesar ? ' kartu-soal__isi--besar' : ''}`}>{teks}</span>
        {showPinyin && sub ? <span className="kartu-soal__sub">{sub}</span> : null}
      </div>
    </div>
  );
}
