// Pilihan mode (Anak atau Dewasa), disimpan di `cilukata.mode.v1`. Padanan `ModeStore` di iOS, tanpa PIN orang tua
// (keputusan proyek web: mode bisa diganti bebas, karena tidak ada akun dan tidak ada yang perlu dikunci).
// Mode yang belum dipilih atau data yang rusak diperlakukan sebagai Anak (dibatasi).
import { isAppMode, isRestricted, type AppMode } from '@base/entity/app-mode.model';
import type { Course } from '@base/entity/course.model';
import { ContentFilter } from './content-filter.service';
import { defaultStorage, type KeyValueStore } from '@base/security/storage.service';
import { storageKey, VersionedStore } from '@base/security/versioned-store.service';

/** Bentuk data yang disimpan (isi versi 1). */
interface ModeData {
  mode: AppMode;
}

/** Memeriksa data tersimpan; null bila mode tidak dikenal. */
function validateMode(raw: unknown): ModeData | null {
  if (typeof raw !== 'object' || raw === null) return null;
  const mode = (raw as Record<string, unknown>).mode;
  return isAppMode(mode) ? { mode } : null;
}

/** Menyimpan pilihan mode. Setiap perubahan langsung ditulis. */
export class ModeStore {
  private current: AppMode;
  private readonly store: VersionedStore<ModeData>;
  private readonly listeners = new Set<() => void>();
  /** Hasil membaca data saat dibuka ('kosong', 'ok', 'rusak', ...). */
  readonly loadStatus: string;
  /** False bila penulisan terakhir gagal. */
  saveOk = true;

  /** Membuka pilihan mode dari penyimpanan; tanpa data berarti belum dipilih. */
  constructor(storage: KeyValueStore = defaultStorage()) {
    this.store = new VersionedStore<ModeData>({ key: storageKey('mode'), version: 1, validate: validateMode, storage });
    const loaded = this.store.load();
    this.loadStatus = loaded.status;
    this.current = loaded.data?.mode ?? 'belumDipilih';
  }

  /** Mode saat ini. */
  get mode(): AppMode { return this.current; }
  /** True bila isi dibatasi (Anak atau belum dipilih). */
  get restricted(): boolean { return isRestricted(this.current); }
  /** True bila pelajar sudah memilih Anak atau Dewasa. */
  get hasChosen(): boolean { return this.current !== 'belumDipilih'; }

  /** Mengambil pilihan terbaru bila tab lain sudah menggantinya. */
  segarkan(): void {
    const baru = this.store.loadBerubah();
    if (!baru) return;
    this.current = baru.mode;
    this.beritahu();
  }

  /** Memilih Mode Anak. */
  chooseKids(): void { this.set('anak'); }
  /** Memilih Mode Dewasa. */
  chooseAdult(): void { this.set('dewasa'); }

  /** Mendaftar pendengar perubahan. Mengembalikan fungsi berhenti. */
  subscribe(listener: () => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  /** Mengganti mode, menulis, dan memberi tahu pendengar. */
  private set(mode: AppMode): void {
    this.current = mode;
    this.saveOk = this.store.save({ mode });
    this.beritahu();
  }

  private beritahu(): void {
    for (const l of [...this.listeners]) l();
  }
}

/**
 * Saringan materi untuk sebuah mode, untuk `loadCourse(..., { filter })`.
 * Anak dan belum dipilih memakai saringan anak; Dewasa tidak menyaring (undefined).
 */
export function filterForMode(mode: AppMode): ((course: Course) => Course) | undefined {
  return isRestricted(mode) ? (course) => ContentFilter.kids(course).course : undefined;
}
