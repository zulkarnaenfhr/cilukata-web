// Teks peringatan bila perangkat tidak bisa mengeluarkan suara bahasa yang dipelajari.
import type { AppLanguage } from '@base/entity/app-language.model';

/** Peringatan bila perangkat tidak punya suara bahasa yang dipelajari. */
export function teksPeringatanSuara(bahasa: AppLanguage, didukung = true): string {
  if (!didukung) return 'Browser ini belum bisa mengeluarkan suara, jadi soal dengar diganti soal baca. Coba buka lewat Safari atau Chrome terbaru.';
  const nama = bahasa === 'english' ? 'Inggris' : 'Mandarin';
  return `Perangkat ini belum punya suara bahasa ${nama}, jadi soal dengar diganti soal baca. ` +
    `Pasang suara ${nama} di pengaturan perangkat kalau mau mendengar.`;
}
