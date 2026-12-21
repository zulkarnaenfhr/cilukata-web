// Tipe bersama tampilan soal. Setiap jenis soal punya satu komponen yang menggambar soalnya;
// halaman Pelajaran hanya bicara lewat tipe ini (jawaban dilaporkan lewat `ubahDraf`).
import type { Exercise } from '@base/entity/course.model';
import type { Session } from '@service/session.service';

/** Keadaan jawaban yang dilaporkan soal ke halaman pelajaran (padanan `AnswerDraft` di iOS). */
export interface Draf {
  /** Jawaban sudah cukup untuk diperiksa (tombol Periksa/Lanjut aktif). */
  siap: boolean;
  /** Jawaban benar (hanya berarti bila `siap`). */
  benar: boolean;
  /** Teks jawaban benar untuk panel umpan balik. */
  jawabanBenar: string;
}

/** Draf awal: belum bisa diperiksa. */
export const DRAF_KOSONG: Draf = { siap: false, benar: false, jawabanBenar: '' };

/** Yang diberikan halaman pelajaran kepada setiap komponen soal. */
export interface PropsSoal {
  soal: Exercise;
  session: Session;
  /** Dipanggil soal tiap kali jawabannya berubah. */
  ubahDraf: (draf: Draf) => void;
  /** Jawaban sudah diperiksa: tunjukkan mana yang benar dan salah, lalu kunci. */
  diperiksa: boolean;
  /** Soal bicara: mikrofon tidak bisa dipakai, jadi halaman melewati soal ini tanpa merugikan skor. */
  lewatiBicara?: () => void;
}
