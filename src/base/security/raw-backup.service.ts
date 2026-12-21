// Salinan mentah data yang tidak terbaca, disimpan sebelum data itu tertimpa.
// Padanan `RawBackup` di iOS.
import type { KeyValueStore } from './storage.service';

/** Akhiran kunci untuk salinan pertama. */
export const SUFFIX_RUSAK = '.rusak';
/** Akhiran tambahan untuk salinan data rusak yang berikutnya. */
export const SUFFIX_TERBARU = '.terbaru';

/**
 * Menyalin isi mentah `key` bila ada.
 * Salinan pertama (`<key>.rusak`) tidak pernah ditimpa. Data rusak berikutnya yang isinya berbeda
 * masuk ke `<key>.rusak.terbaru` (menimpa `terbaru` sebelumnya). Isi yang sama tidak disalin dua kali.
 * @returns true bila ada salinan baru yang ditulis
 */
export function keepRawBackup(key: string, store: KeyValueStore): boolean {
  const raw = store.getItem(key);
  if (raw === null) return false;
  const first = key + SUFFIX_RUSAK;
  try {
    const sudah = store.getItem(first);
    if (sudah === null) {
      store.setItem(first, raw);
      return true;
    }
    if (sudah !== raw && store.getItem(first + SUFFIX_TERBARU) !== raw) {
      store.setItem(first + SUFFIX_TERBARU, raw);
      return true;
    }
  } catch {
    // Ruang penuh: salinan gagal, tetapi aplikasi tetap harus bisa dibuka.
  }
  return false;
}

/** Menghapus kedua salinan mentah `key` (dipakai "Atur ulang kemajuan", yang menghapus semua data belajar). */
export function removeRawBackups(key: string, store: KeyValueStore): void {
  try {
    store.removeItem(key + SUFFIX_RUSAK);
    store.removeItem(key + SUFFIX_RUSAK + SUFFIX_TERBARU);
  } catch {
    // Penyimpanan dilarang: tidak ada yang bisa dihapus.
  }
}
