// Pendaftaran service worker dan pemantauan versi baru. Service workernya sendiri dibuat saat build
// (`tools/sw.template.js` lewat `tools/pwa-plugin.mjs`). Alurnya:
//  1. `mulai()` mendaftarkan `sw.js`. Pemasangan pertama menyimpan semua kerangka dan materi lalu status menjadi `siap-offline`.
//  2. Browser memeriksa `sw.js` tiap halaman dibuka dan tiap halaman kembali terlihat. Bila berbeda, versi baru diunduh
//     dan menunggu; status menjadi `pembaruan` (layar menampilkan kartu "versi baru tersedia").
//  3. `perbarui()` meminta versi baru mengambil alih; begitu ia aktif (`controllerchange`) halaman dimuat ulang sekali.
import type { PwaPort, StatusPwa } from '@base/entity/pwa-port.model';

/** Bagian service worker (`ServiceWorker`) yang dipakai. */
export interface PekerjaPwa {
  readonly state: string;
  addEventListener(jenis: 'statechange', pendengar: () => void): void;
  postMessage(pesan: unknown): void;
}

/** Bagian pendaftaran (`ServiceWorkerRegistration`) yang dipakai. */
export interface PendaftaranPwa {
  readonly installing: PekerjaPwa | null;
  readonly waiting: PekerjaPwa | null;
  readonly active: PekerjaPwa | null;
  addEventListener(jenis: 'updatefound', pendengar: () => void): void;
  update(): Promise<unknown>;
}

/** Bagian `navigator.serviceWorker` yang dipakai. */
export interface WadahPekerja {
  /** Service worker yang sedang mengendalikan halaman ini; null pada kunjungan pertama. */
  readonly controller: unknown;
  register(url: string): Promise<PendaftaranPwa>;
  addEventListener(jenis: 'controllerchange', pendengar: () => void): void;
}

/** Bagian dokumen (`document`) yang dipantau. */
export interface DokumenPwa {
  readonly visibilityState: string;
  addEventListener(jenis: 'visibilitychange', pendengar: () => void): void;
}

/** Pilihan service PWA. */
export interface OpsiPwa {
  /** `navigator.serviceWorker`; null bila browser tidak punya. */
  wadah: WadahPekerja | null;
  /** Alamat sw.js relatif terhadap halaman. */
  urlSw?: string;
  /** Memuat ulang halaman (bawaan `location.reload`). */
  muatUlang?: () => void;
  /** Dokumen yang dipantau untuk memeriksa versi baru saat halaman kembali terlihat. */
  dokumen?: DokumenPwa | null;
}

/** `navigator.serviceWorker` dari sebuah jendela, atau null bila tidak ada. */
export function wadahDariJendela(win: Window = window): WadahPekerja | null {
  const w = win.navigator as unknown as { serviceWorker?: WadahPekerja } | undefined;
  return w?.serviceWorker ?? null;
}

/** PWA nyata berbasis service worker. */
export class PwaService implements PwaPort {
  private keadaan: StatusPwa = 'tidak-aktif';
  private readonly pendengar = new Set<() => void>();
  private pendaftaran: PendaftaranPwa | null = null;
  /** Pelajar sudah menekan "Perbarui sekarang": muat ulang begitu versi baru aktif. */
  private diminta = false;
  private readonly wadah: WadahPekerja | null;
  private readonly urlSw: string;
  private readonly muatUlang: () => void;
  private readonly dokumen: OpsiPwa['dokumen'];

  constructor(opsi: OpsiPwa) {
    this.wadah = opsi.wadah;
    this.urlSw = opsi.urlSw ?? './sw.js';
    this.muatUlang = opsi.muatUlang ?? (() => window.location.reload());
    this.dokumen = opsi.dokumen === undefined ? (typeof document === 'undefined' ? null : document) : opsi.dokumen;
  }

  get status(): StatusPwa { return this.keadaan; }

  subscribe(listener: () => void): () => void {
    this.pendengar.add(listener);
    return () => this.pendengar.delete(listener);
  }

  /** Mengganti status dan memberi tahu layar bila berubah. */
  private atur(baru: StatusPwa): void {
    if (this.keadaan === baru) return;
    this.keadaan = baru;
    for (const l of [...this.pendengar]) l();
  }

  /** Mendaftarkan service worker. Gagal mendaftar (mis. halaman tidak aman) tidak mengganggu aplikasi. */
  async mulai(): Promise<void> {
    if (!this.wadah || this.pendaftaran) return;
    this.atur('mendaftar');
    this.wadah.addEventListener('controllerchange', () => { if (this.diminta) this.muatUlang(); });
    let daftar: PendaftaranPwa;
    try { daftar = await this.wadah.register(this.urlSw); } catch { this.atur('tidak-aktif'); return; }
    this.pendaftaran = daftar;
    daftar.addEventListener('updatefound', () => { if (daftar.installing) this.pantau(daftar.installing); });
    if (daftar.installing) this.pantau(daftar.installing);
    if (daftar.waiting) this.pantau(daftar.waiting);
    if (!daftar.installing && !daftar.waiting && daftar.active) this.atur('siap-offline');
    // Versi baru dicari lagi saat pelajar kembali ke halaman ini (aplikasi yang dibiarkan terbuka berhari-hari).
    this.dokumen?.addEventListener('visibilitychange', () => {
      if (this.dokumen?.visibilityState === 'visible') daftar.update().catch(() => {});
    });
  }

  /** Memantau satu service worker sampai terpasang. Dengan pengendali yang sudah ada, yang terpasang adalah versi baru. */
  private pantau(pekerja: PekerjaPwa): void {
    const periksa = (): void => {
      if (pekerja.state === 'installed') this.atur(this.wadah?.controller ? 'pembaruan' : 'siap-offline');
      else if (pekerja.state === 'activated' && this.keadaan !== 'pembaruan') this.atur('siap-offline');
    };
    pekerja.addEventListener('statechange', periksa);
    periksa();
  }

  perbarui(): void {
    const menunggu = this.pendaftaran?.waiting;
    if (!menunggu) return;
    this.diminta = true;
    menunggu.postMessage({ type: 'LEWATI_TUNGGU' });
  }
}

/** Service PWA untuk jendela browser; null-wadah bila browser tidak punya service worker. */
export function buatPwaBrowser(win: Window = window): PwaService {
  return new PwaService({ wadah: wadahDariJendela(win), dokumen: win.document ?? null });
}
