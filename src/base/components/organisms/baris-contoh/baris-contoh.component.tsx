// Satu baris contoh (Hanzi, pinyin, arti) dengan tombol suara dan (untuk kata) tombol simpan ke kartu hafalan;
// dipakai kartu materi dan panduan unit.
import { Ikon } from '@base/components/atoms';
import type { Example } from '@base/entity/course.model';
import type { SpeechPort } from '@base/entity/speech-port.model';
import { pesan } from '@base/helper/message/id.message';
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
  /** Tombol simpan ke kartu hafalan; tidak ada bila contohnya kalimat. */
  simpan?: { tersimpan: boolean; onUbah: () => void };
  /** Peran WAI-ARIA, mis. `listitem` bila ditaruh di dalam daftar. */
  role?: string;
}

/** Baris contoh. */
export function BarisContoh({ contoh, speech, showPinyin, kursusInggris, kartu, role, simpan }: PropsBarisContoh) {
  return (
    <div className={kartu ? 'contoh contoh--kartu' : 'contoh'} role={role}>
      {bisaDiucapkan(contoh.hz, kursusInggris) ? <TombolSuara speech={speech} teks={contoh.hz} ukuran={44} /> : null}
      <div className="contoh__teks">
        <span className="contoh__hz hanzi">{contoh.hz}</span>
        {showPinyin && contoh.py ? <span className="contoh__py">{contoh.py}</span> : null}
        {contoh.id ? <span className="contoh__id">{contoh.id}</span> : null}
      </div>
      {simpan ? (
        <button
          type="button" className="contoh__simpan" aria-pressed={simpan.tersimpan} onClick={simpan.onUbah}
          aria-label={pesan(simpan.tersimpan ? 'kartu.hapusKata' : 'kartu.simpanKata', { kata: contoh.hz })}
        >
          <Ikon nama={simpan.tersimpan ? 'tersimpan' : 'simpan'} ukuran={22} />
        </button>
      ) : null}
    </div>
  );
}
