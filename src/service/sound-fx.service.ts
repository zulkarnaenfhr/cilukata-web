// Efek suara pendek (benar, salah, cocok, selesai) dari berkas wav di `public/sounds/`.
// Padanan `SoundFX` di iOS. Dimuat di awal supaya langsung bunyi saat dibutuhkan.
import type { NamaEfek, SoundPort } from '@base/entity/speech-port.model';

/** Pemutar satu berkas (subset `HTMLAudioElement`). */
export interface PemutarBerkas {
  currentTime: number;
  volume: number;
  preload?: string;
  play(): Promise<void> | void;
}

/** Semua efek dan volumenya (sama dengan iOS). */
export const EFEK: Record<NamaEfek, { berkas: string; volume: number }> = {
  correct: { berkas: 'correct.wav', volume: 0.7 },
  wrong: { berkas: 'wrong.wav', volume: 0.7 },
  match: { berkas: 'match.wav', volume: 0.7 },
  complete: { berkas: 'complete.wav', volume: 0.8 },
};

/** Pilihan membuat pemutar efek. */
export interface PilihanEfek {
  /** Awalan alamat berkas, mis. "./sounds/". */
  dasar?: string;
  /** Pembuat pemutar; bawaan `new Audio(url)`. */
  buat?: (url: string) => PemutarBerkas;
  /** Efek boleh bunyi (mis. pengaturan menyala dan pelajar tidak memilih "tidak bisa mendengar"). */
  aktif?: () => boolean;
}

/** Efek suara. Galat memutar (mis. kebijakan putar otomatis browser) diabaikan. */
export class SoundFX implements SoundPort {
  private readonly pemutar = new Map<NamaEfek, PemutarBerkas>();
  private readonly aktif: () => boolean;

  constructor(pilihan: PilihanEfek = {}) {
    const dasar = pilihan.dasar ?? './sounds/';
    const buat = pilihan.buat ?? ((url) => new Audio(url));
    this.aktif = pilihan.aktif ?? (() => true);
    for (const [nama, info] of Object.entries(EFEK) as Array<[NamaEfek, (typeof EFEK)[NamaEfek]]>) {
      try {
        const p = buat(dasar + info.berkas);
        p.volume = info.volume;
        p.preload = 'auto';
        this.pemutar.set(nama, p);
      } catch {
        // Efek hanya pelengkap: tanpa pemutar, pelajaran tetap jalan.
      }
    }
  }

  /** Efek yang berhasil disiapkan (untuk tes). */
  get tersedia(): NamaEfek[] {
    return [...this.pemutar.keys()];
  }

  play(efek: NamaEfek): void {
    const p = this.pemutar.get(efek);
    if (!p || !this.aktif()) return;
    try {
      p.currentTime = 0;
      const hasil = p.play();
      if (hasil && typeof (hasil as Promise<void>).catch === 'function') (hasil as Promise<void>).catch(() => {});
    } catch {
      // diabaikan
    }
  }
}
