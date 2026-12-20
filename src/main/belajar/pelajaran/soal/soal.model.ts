// Tipe bersama tampilan soal. Setiap jenis soal punya satu berkas yang membuat `TampilanSoal`;
// layar pelajaran hanya bicara lewat tipe ini (jawaban dilaporkan lewat `ubahDraf`).
import type { Session } from '@service/session.service';
import type { Exercise } from '@base/entity/course.model';

/** Keadaan jawaban yang dilaporkan soal ke layar pelajaran (padanan `AnswerDraft` di iOS). */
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

/** Yang disediakan layar pelajaran untuk setiap soal. */
export interface KonteksSoal {
  session: Session;
  /** Dipanggil soal tiap kali jawabannya berubah. */
  ubahDraf(draf: Draf): void;
  /** Menjadwalkan kerja nanti; semuanya dibatalkan saat soal berganti atau layar ditutup. */
  tunda(ms: number, fn: () => void): void;
  /** Mengacak daftar dengan pengacak sesi (tetap di tes). */
  acak<T>(daftar: readonly T[]): T[];
}

/** Tampilan satu soal. */
export interface TampilanSoal {
  el: HTMLElement;
  /** Jawaban sudah diperiksa: tunjukkan mana yang benar dan salah, lalu kunci. */
  periksa(): void;
  /** Membersihkan pendengar dan penghitung waktu milik soal. */
  destroy(): void;
}

/** Pembuat tampilan untuk satu jenis soal. */
export type PembuatTampilan = (soal: Exercise, ctx: KonteksSoal) => TampilanSoal;
