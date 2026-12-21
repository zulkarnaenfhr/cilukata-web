// Petunjuk "Tambah ke Layar Utama" untuk iPhone dan iPad. Safari iOS tidak punya tombol pasang otomatis seperti Chrome,
// jadi pelajar diberi tahu caranya sekali. Hilang selamanya setelah ditutup, atau bila aplikasi sudah dibuka dari layar utama.
import { storageKey, VersionedStore } from '@base/security/versioned-store.service';
import { defaultStorage, type KeyValueStore } from '@base/security/storage.service';

/** Keadaan perangkat yang menentukan perlu tidaknya petunjuk. */
export interface LingkunganPasang {
  userAgent: string;
  maxTouchPoints: number;
  /** Aplikasi sedang dibuka dari layar utama (mode aplikasi). */
  standalone: boolean;
}

/** Perangkat iOS (iPhone, iPad, iPod). iPadOS memakai nama Macintosh tetapi punya layar sentuh. */
export function adalahIos(l: Pick<LingkunganPasang, 'userAgent' | 'maxTouchPoints'>): boolean {
  return /iPhone|iPad|iPod/.test(l.userAgent) || (/Macintosh/.test(l.userAgent) && l.maxTouchPoints > 1);
}

/** Lingkungan dari jendela browser. */
export function lingkunganDariJendela(win: Window = window): LingkunganPasang {
  const nav = win.navigator as (Navigator & { standalone?: boolean }) | undefined;
  return {
    userAgent: nav?.userAgent ?? '',
    maxTouchPoints: nav?.maxTouchPoints ?? 0,
    standalone: nav?.standalone === true || win.matchMedia?.('(display-mode: standalone)').matches === true,
  };
}

/** Bentuk simpanan: petunjuk sudah ditutup. */
interface DataPetunjuk {
  ditutup: boolean;
}

/** Penentu dan pengingat petunjuk pasang. */
export class PetunjukPasang {
  private ditutup: boolean;
  private readonly store: VersionedStore<DataPetunjuk>;
  private readonly pendengar = new Set<() => void>();

  constructor(
    storage: KeyValueStore = defaultStorage(),
    private readonly lingkungan: () => LingkunganPasang = () => lingkunganDariJendela(),
  ) {
    this.store = new VersionedStore<DataPetunjuk>({
      key: storageKey('petunjuk-pasang'), version: 1, storage,
      validate: (d) => (typeof d === 'object' && d !== null ? { ditutup: (d as Record<string, unknown>).ditutup === true } : null),
    });
    this.ditutup = this.store.load().data?.ditutup === true;
  }

  /** Petunjuk perlu tampil: perangkat iOS, belum dibuka dari layar utama, dan belum pernah ditutup. */
  get tampil(): boolean {
    const l = this.lingkungan();
    return !this.ditutup && adalahIos(l) && !l.standalone;
  }

  /** Menutup petunjuk untuk selamanya. */
  tutup(): void {
    this.ditutup = true;
    this.store.save({ ditutup: true });
    for (const p of [...this.pendengar]) p();
  }

  subscribe(listener: () => void): () => void {
    this.pendengar.add(listener);
    return () => this.pendengar.delete(listener);
  }
}
