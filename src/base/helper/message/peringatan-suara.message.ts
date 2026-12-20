// Teks peringatan bila perangkat tidak bisa mengeluarkan suara bahasa yang dipelajari.
import type { AppLanguage } from '@base/entity/app-language.model';
import { pesan } from './id.message';

/** Peringatan bila perangkat tidak punya suara bahasa yang dipelajari. */
export function teksPeringatanSuara(bahasa: AppLanguage, didukung = true): string {
  if (!didukung) return pesan('suara.tidakDidukung');
  return pesan('suara.tidakAda', { bahasa: pesan(bahasa === 'english' ? 'suara.bahasa.english' : 'suara.bahasa.mandarin') });
}
