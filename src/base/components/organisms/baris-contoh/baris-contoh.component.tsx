// Satu baris contoh (Hanzi, pinyin, arti) dengan tombol suara; dipakai kartu materi dan panduan unit.
import type { Example } from '@base/entity/course.model';
import type { SpeechPort } from '@base/entity/speech-port.model';
import { bisaDiucapkan } from '@base/helper/util/teks.util';
import { TombolSuara } from '@base/components/molecules';
import './baris-contoh.component.css';

/** Pilihan baris contoh. */
export interface PropsBarisContoh {
  contoh: Example;
  speech: SpeechPort;
  /** Tampilkan pinyin / cara baca. */
  showPinyin: boolean;
  /** Kursus Inggris: kalimat berhuruf juga bisa dibacakan. */
  kursusInggris: boolean;
  /** Bentuk kartu putih bergaris (kartu materi) atau kotak lembut (panduan). */
  kartu?: boolean;
  /** Peran WAI-ARIA, mis. `listitem` bila ditaruh di dalam daftar. */
  role?: string;
}

/** Baris contoh. */
export function BarisContoh({ contoh, speech, showPinyin, kursusInggris, kartu, role }: PropsBarisContoh) {
  return (
    <div className={kartu ? 'contoh contoh--kartu' : 'contoh'} role={role}>
      {bisaDiucapkan(contoh.hz, kursusInggris) ? <TombolSuara speech={speech} teks={contoh.hz} ukuran={44} /> : null}
      <div className="contoh__teks">
        <span className="contoh__hz hanzi">{contoh.hz}</span>
        {showPinyin && contoh.py ? <span className="contoh__py">{contoh.py}</span> : null}
        {contoh.id ? <span className="contoh__id">{contoh.id}</span> : null}
      </div>
    </div>
  );
}
