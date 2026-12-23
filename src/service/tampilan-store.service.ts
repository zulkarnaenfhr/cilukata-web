// Pilihan bahasa tampilan (Indonesia atau Inggris), disimpan di `cilukata.tampilan.v1`. Berkasnya sendiri supaya
// "Atur ulang kemajuan" tidak mengubahnya dan bisa dipilih sebelum ada kemajuan apa pun. Tanpa data: Indonesia.
import { BAHASA_BAWAAN, isBahasaTampilan, pakaiBahasaTampilan, type BahasaTampilan } from '@base/helper/message/tampilan.message';
import { defaultStorage, type KeyValueStore } from '@base/security/storage.service';
import { storageKey, VersionedStore } from '@base/security/versioned-store.service';

/** Bentuk data yang disimpan (isi versi 1). */
interface TampilanData {
  bahasa: BahasaTampilan;
}

/** Memeriksa data tersimpan; null bila kodenya tidak dikenal. */
function validateTampilan(raw: unknown): TampilanData | null {
  if (typeof raw !== 'object' || raw === null) return null;
  const bahasa = (raw as Record<string, unknown>).bahasa;
  return isBahasaTampilan(bahasa) ? { bahasa } : null;
}

/** Menyimpan bahasa tampilan dan memasangnya untuk `pesan()` dan `label()`. */
export class TampilanStore {
  private current: BahasaTampilan;
  private readonly store: VersionedStore<TampilanData>;
  private readonly listeners = new Set<() => void>();

  /** Membuka pilihan dari penyimpanan lalu langsung memakainya. */
  constructor(storage: KeyValueStore = defaultStorage()) {
    this.store = new VersionedStore<TampilanData>({ key: storageKey('tampilan'), version: 1, validate: validateTampilan, storage });
    this.current = this.store.load().data?.bahasa ?? BAHASA_BAWAAN;
    pakaiBahasaTampilan(this.current);
  }

  /** Bahasa tampilan saat ini. */
  get bahasa(): BahasaTampilan { return this.current; }

  /** Mengganti bahasa tampilan (tersimpan). */
  pilih(bahasa: BahasaTampilan): void {
    this.current = bahasa;
    pakaiBahasaTampilan(bahasa);
    this.store.save({ bahasa });
    this.beritahu();
  }

  /** Mengambil pilihan terbaru bila tab lain sudah menggantinya. */
  segarkan(): void {
    const baru = this.store.loadBerubah();
    if (!baru) return;
    this.current = baru.bahasa;
    pakaiBahasaTampilan(baru.bahasa);
    this.beritahu();
  }

  /** Mendaftar pendengar perubahan. Mengembalikan fungsi berhenti. */
  subscribe(listener: () => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  private beritahu(): void {
    for (const l of [...this.listeners]) l();
  }
}
