// Menyimpan aplikasi ke layar utama. Chrome dan Edge bisa langsung lewat dialog browser; Safari iOS dan browser di dalam
// aplikasi lain tidak punya tombol otomatis, jadi pelajar diberi tahu caranya. Kartu ajakannya hilang selamanya setelah
// ditutup; tombol di Profil dan layar masuk tetap ada selama aplikasi belum dibuka dari layar utama.
import { storageKey, VersionedStore } from '@base/security/versioned-store.service';
import { defaultStorage, type KeyValueStore } from '@base/security/storage.service';
import type { CaraPasang, PromptPasang } from '@base/entity/pasang.model';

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

/** Browser di dalam aplikasi lain (Instagram, Threads alias "Barcelona", TikTok, dan sejenisnya) tidak bisa memasang aplikasi. */
export function dalamAplikasi(userAgent: string): boolean {
  return /Instagram|Barcelona|FBAN|FBAV|FB_IAB|Line\/|musical_ly|BytedanceWebview|TikTok|WhatsApp|Snapchat|MicroMessenger|; wv\)/.test(userAgent);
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

  /** Tawaran pasang dari browser (Chrome, Edge) yang belum dipakai. */
  private prompt: PromptPasang | null = null;
  private terpasang = false;

  /** Cara memasang di perangkat ini. */
  get cara(): CaraPasang {
    const l = this.lingkungan();
    if (this.terpasang || l.standalone) return 'terpasang';
    if (dalamAplikasi(l.userAgent)) return 'dalam-aplikasi';
    if (this.prompt) return 'langsung';
    if (adalahIos(l)) return 'ios';
    return /Android/.test(l.userAgent) ? 'android' : 'desktop';
  }

  /** Kartu ajakan perlu tampil: di HP, belum terpasang, dan belum pernah ditutup. */
  get tampil(): boolean {
    const cara = this.cara;
    if (this.ditutup || cara === 'terpasang' || cara === 'desktop') return false;
    return true;
  }

  /** Menyimpan tawaran pasang dari peristiwa `beforeinstallprompt`. */
  tangkap(prompt: PromptPasang): void {
    this.prompt = prompt;
    this.beritahu();
  }

  /** Menampilkan dialog pasang milik browser. Tawarannya hanya bisa dipakai sekali. */
  async pasang(): Promise<void> {
    const prompt = this.prompt;
    if (!prompt) return;
    await prompt.prompt();
    const pilihan = await prompt.userChoice;
    this.prompt = null;
    if (pilihan.outcome === 'accepted') this.terpasang = true;
    this.beritahu();
  }

  /** Browser memberi tahu aplikasi sudah terpasang. */
  tandaiTerpasang(): void {
    this.terpasang = true;
    this.prompt = null;
    this.beritahu();
  }

  private beritahu(): void {
    for (const p of [...this.pendengar]) p();
  }

  /** Menutup petunjuk untuk selamanya. */
  tutup(): void {
    this.ditutup = true;
    this.store.save({ ditutup: true });
    this.beritahu();
  }

  subscribe(listener: () => void): () => void {
    this.pendengar.add(listener);
    return () => this.pendengar.delete(listener);
  }
}
