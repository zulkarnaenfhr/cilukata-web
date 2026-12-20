// Aturan kapan soal bicara boleh dipakai. Padanan sederhana `SpeechPolicy` di iOS.
// Pengenalan ucapan di browser bisa mengirim suara ke server pihak browser, jadi di Mode Anak soal bicara
// selalu mati (tanpa PIN, tanpa jalur ketik). Di Mode Dewasa soal bicara menyala bila browser punya pengenalan ucapan.
import type { AppMode } from '@base/entity/app-mode.model';
import { isRestricted } from '@base/entity/app-mode.model';

/**
 * True bila soal bicara harus dimatikan (dilewati lewat `adapted` dan `LessonRun`).
 * @param mode mode pemakai (belum dipilih dihitung seperti Anak)
 * @param recognitionAvailable apakah browser punya pengenalan ucapan dan izin mikrofon belum ditolak
 */
export function speakingOff(mode: AppMode, recognitionAvailable: boolean): boolean {
  return isRestricted(mode) || !recognitionAvailable;
}
