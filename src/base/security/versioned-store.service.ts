// Penyimpanan berversi untuk satu kunci. Isi ditulis sebagai `{ "v": <versi>, "data": ... }`.
// Data versi lama dimigrasi lewat daftar fungsi; data yang tidak terbaca disalin dulu ke `<kunci>.rusak`
// (lihat raw-backup.ts) sebelum aplikasi memakai nilai bawaan. Kolom baru sebaiknya selalu opsional
// supaya data lama tetap terbaca tanpa migrasi.
import type { KeyValueStore } from './storage.service';
import { keepRawBackup, removeRawBackups } from './raw-backup.service';

/** Fungsi yang mengubah isi versi N menjadi isi versi N+1. */
export type Migration = (data: unknown) => unknown;

/** Pengaturan satu penyimpanan. */
export interface VersionedStoreOptions<T> {
  /** Kunci penyimpanan, mis. `cilukata.progress.v1` (lihat `storageKey`). */
  key: string;
  /** Versi isi terbaru yang ditulis aplikasi ini (bilangan bulat mulai 1). */
  version: number;
  /** `migrations[n]` mengubah isi versi n menjadi versi n+1. Harus ada untuk 1 sampai version-1. */
  migrations?: Record<number, Migration>;
  /** Memeriksa isi akhir dan melengkapi kolom yang belum ada. Kembalikan null bila isi tidak masuk akal. */
  validate?: (data: unknown) => T | null;
  /** Tempat simpan; bawaan `localStorage`. */
  storage: KeyValueStore;
}

/** Hasil membaca. `data` null berarti pemanggil memakai nilai bawaan. */
export interface LoadResult<T> {
  /**
   * - kosong: belum ada data tersimpan
   * - ok: data terbaca apa adanya
   * - dimigrasi: data lama berhasil diubah ke versi terbaru (belum ditulis ulang sampai `save`)
   * - rusak: tidak terbaca; salinan mentah dibuat
   * - lebih-baru: ditulis aplikasi versi lebih baru; tidak dibaca dan disalin dulu supaya tidak hilang
   */
  status: 'kosong' | 'ok' | 'dimigrasi' | 'rusak' | 'lebih-baru';
  data: T | null;
  /** Versi isi yang ditemukan di penyimpanan (bila terbaca). */
  fromVersion?: number;
}

/** Nama kunci: `cilukata.<nama>.v<generasi>`. Generasi hanya naik bila bentuk amplop `{v, data}` berubah. */
export function storageKey(name: string, generation = 1): string {
  return `cilukata.${name}.v${generation}`;
}

/** True bila nilai berupa objek biasa. */
function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

/** Penyimpanan berversi untuk satu kunci. */
export class VersionedStore<T> {
  /** Isi mentah yang terakhir dibaca atau ditulis, untuk tahu apakah tab lain sudah menulis. */
  private terakhir: string | null = null;

  constructor(private readonly options: VersionedStoreOptions<T>) {
    if (!Number.isInteger(options.version) || options.version < 1) throw new Error('version harus bilangan bulat >= 1');
    for (let v = 1; v < options.version; v++)
      if (!options.migrations?.[v]) throw new Error(`migrasi dari versi ${v} belum ada untuk ${options.key}`);
  }

  /** Membaca dan memigrasi data. Tidak pernah melempar galat dan tidak menulis apa pun selain salinan data rusak. */
  load(): LoadResult<T> {
    const { key, version, storage } = this.options;
    let raw: string | null;
    try {
      raw = storage.getItem(key);
    } catch {
      return { status: 'kosong', data: null };
    }
    this.terakhir = raw;
    if (raw === null) return { status: 'kosong', data: null };

    let envelope: unknown;
    try {
      envelope = JSON.parse(raw);
    } catch {
      return this.broken();
    }
    if (!isRecord(envelope) || !Number.isInteger(envelope.v) || (envelope.v as number) < 1 || !('data' in envelope)) return this.broken();

    const stored = envelope.v as number;
    if (stored > version) {
      keepRawBackup(key, storage);
      return { status: 'lebih-baru', data: null, fromVersion: stored };
    }
    let data: unknown = envelope.data;
    try {
      for (let v = stored; v < version; v++) data = this.options.migrations![v]!(data);
      const valid = this.options.validate ? this.options.validate(data) : (data as T);
      if (valid === null || valid === undefined) return this.broken(stored);
      return { status: stored === version ? 'ok' : 'dimigrasi', data: valid, fromVersion: stored };
    } catch {
      return this.broken(stored);
    }
  }

  /**
   * Data terbaru bila isinya berubah sejak terakhir dibaca atau ditulis di sini (artinya tab lain menulis).
   * null bila tidak berubah, sudah dihapus, atau tidak terbaca: pemanggil tetap memakai data di memori.
   */
  loadBerubah(): T | null {
    try {
      if (this.options.storage.getItem(this.options.key) === this.terakhir) return null;
    } catch {
      return null;
    }
    return this.load().data;
  }

  /** Mengamankan isi mentah lalu melapor bahwa data tidak terbaca. */
  private broken(fromVersion?: number): LoadResult<T> {
    keepRawBackup(this.options.key, this.options.storage);
    return { status: 'rusak', data: null, fromVersion };
  }

  /**
   * Menulis data dengan versi terbaru.
   * @returns false bila gagal (mis. ruang penuh atau penyimpanan dilarang); aplikasi tetap jalan
   */
  save(data: T): boolean {
    try {
      const raw = JSON.stringify({ v: this.options.version, data });
      this.options.storage.setItem(this.options.key, raw);
      this.terakhir = raw;
      return true;
    } catch {
      return false;
    }
  }

  /** Menghapus salinan data rusak milik kunci ini. */
  clearBackups(): void {
    removeRawBackups(this.options.key, this.options.storage);
  }

  /** Menghapus data tersimpan (salinan `.rusak` dibiarkan). */
  clear(): void {
    try {
      this.options.storage.removeItem(this.options.key);
    } catch {
      // Penyimpanan dilarang: tidak ada yang perlu dihapus.
    }
  }
}
