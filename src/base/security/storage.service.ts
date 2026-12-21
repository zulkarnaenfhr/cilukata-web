// Tempat simpan kunci-nilai teks. Aslinya `localStorage`; tes dan browser yang melarang penyimpanan
// (mis. mode pribadi tertentu) memakai versi di memori supaya aplikasi tetap jalan sampai ditutup.

/** Bagian dari `Storage` yang dipakai aplikasi. */
export interface KeyValueStore {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

/** Penyimpanan di memori (hilang saat halaman ditutup). */
export class MemoryStorage implements KeyValueStore {
  private readonly data = new Map<string, string>();

  /** Mengambil nilai, atau null bila tidak ada. */
  getItem(key: string): string | null {
    return this.data.get(key) ?? null;
  }

  /** Menyimpan nilai. */
  setItem(key: string, value: string): void {
    this.data.set(key, value);
  }

  /** Menghapus nilai. */
  removeItem(key: string): void {
    this.data.delete(key);
  }
}

/**
 * Penyimpanan bawaan aplikasi: `localStorage` bila bisa dipakai dan ditulis, kalau tidak penyimpanan memori.
 * Memeriksa dengan menulis lalu menghapus satu kunci, karena beberapa browser melempar galat saat ditulis.
 */
export function defaultStorage(): KeyValueStore {
  try {
    const s = globalThis.localStorage;
    const uji = 'cilukata.uji-tulis';
    s.setItem(uji, '1');
    s.removeItem(uji);
    return s;
  } catch {
    return new MemoryStorage();
  }
}

/** Bagian dari `navigator.storage` yang dipakai. */
export interface PersistentStorageApi {
  persist?: () => Promise<boolean>;
  persisted?: () => Promise<boolean>;
}

/**
 * Meminta browser agar tidak menghapus data situs sendiri saat ruang sempit.
 * @returns true bila diberikan; false bila ditolak, tidak didukung, atau gagal (tidak pernah melempar galat)
 */
export async function requestPersistence(api: PersistentStorageApi | undefined = globalThis.navigator?.storage): Promise<boolean> {
  try {
    return (await api?.persist?.()) === true;
  } catch {
    return false;
  }
}

/** Apakah browser sudah berjanji menjaga data situs ini. false bila belum, tidak didukung, atau gagal (tidak melempar galat). */
export async function isPersisted(api: PersistentStorageApi | undefined = globalThis.navigator?.storage): Promise<boolean> {
  try {
    return (await api?.persisted?.()) === true;
  } catch {
    return false;
  }
}
