// Catatan latihan menulis Hanzi, disimpan di `cilukata.library.v1`. Padanan bagian menulis dari `LibraryStore` di iOS
// (kartu hafalan dan riwayat kamus menyusul di berkas yang sama). Tidak ikut dihapus oleh "Atur ulang kemajuan",
// sama dengan iOS.
import { defaultStorage, type KeyValueStore } from '@base/security/storage.service';
import { storageKey, VersionedStore } from '@base/security/versioned-store.service';

/** Tahap latihan menulis. */
export type ModeTulis = 'lihat' | 'jiplak' | 'ingatan';

/** Catatan satu aksara. */
export interface CatatanTulis {
  practiced: number;
  /** Kesalahan paling sedikit saat menulis dari ingatan; null bila belum pernah. */
  bestRecall: number | null;
  /** Kapan terakhir dilatih (ISO 8601). */
  last: string;
}

/** Bentuk data yang disimpan (isi versi 1). */
export interface LibraryData {
  writing: Record<string, CatatanTulis>;
}

/** Bulat dan tidak negatif. */
const cacah = (v: unknown): v is number => Number.isInteger(v) && (v as number) >= 0;

/** Memeriksa data tersimpan atau dari cadangan; catatan yang tidak masuk akal dibuang. */
export function validateTulisan(raw: unknown): LibraryData | null {
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) return null;
  const writing = (raw as Record<string, unknown>).writing;
  if (typeof writing !== 'object' || writing === null || Array.isArray(writing)) return null;
  const hasil: LibraryData = { writing: {} };
  for (const [ch, v] of Object.entries(writing as Record<string, unknown>)) {
    const c = v as Partial<CatatanTulis> | null;
    if (!c || !cacah(c.practiced)) continue;
    hasil.writing[ch] = { practiced: c.practiced, bestRecall: cacah(c.bestRecall) ? c.bestRecall : null, last: typeof c.last === 'string' ? c.last : '' };
  }
  return hasil;
}

/** Penyimpanan catatan latihan. Setiap perubahan langsung ditulis. */
export class LibraryStore {
  private data: LibraryData;
  private readonly store: VersionedStore<LibraryData>;
  private readonly listeners = new Set<() => void>();
  /** False bila penulisan terakhir gagal. */
  saveOk = true;

  constructor(storage: KeyValueStore = defaultStorage(), private readonly clock: () => Date = () => new Date()) {
    this.store = new VersionedStore<LibraryData>({ key: storageKey('library'), version: 1, validate: validateTulisan, storage });
    this.data = this.store.load().data ?? { writing: {} };
  }

  /** Catatan menulis satu aksara. */
  status(ch: string): CatatanTulis | undefined { return this.data.writing[ch]; }
  /** Dikuasai: pernah ditulis dari ingatan dengan paling banyak satu goresan meleset. */
  dikuasai(ch: string): boolean { return (this.data.writing[ch]?.bestRecall ?? 99) <= 1; }
  /** Banyaknya aksara dikuasai di antara yang ditampilkan. */
  jumlahDikuasai(aksara: readonly string[]): number { return aksara.filter((c) => this.dikuasai(c)).length; }

  /** Mencatat satu latihan yang selesai. */
  recordWriting(ch: string, mode: ModeTulis, salah: number): void {
    const lama = this.data.writing[ch];
    const terbaik = mode === 'ingatan' ? Math.min(lama?.bestRecall ?? salah, salah) : lama?.bestRecall ?? null;
    this.ganti({ writing: { ...this.data.writing, [ch]: { practiced: (lama?.practiced ?? 0) + 1, bestRecall: terbaik, last: this.clock().toISOString() } } });
  }

  /** Salinan isi (untuk cadangan). */
  snapshot(): LibraryData { return structuredClone(this.data); }
  /** Mengganti seluruh isi (memulihkan cadangan). */
  replaceAll(data: LibraryData): void { this.ganti(structuredClone(data)); }

  /** Mendaftar pendengar perubahan. Mengembalikan fungsi berhenti. */
  subscribe(listener: () => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  private ganti(data: LibraryData): void {
    this.data = data;
    this.saveOk = this.store.save(data);
    for (const l of [...this.listeners]) l();
  }
}
