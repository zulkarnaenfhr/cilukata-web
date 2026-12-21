// Tes PwaService: pendaftaran, status offline, versi baru menunggu, "Perbarui sekarang", dan pemeriksaan berkala.
// Memakai service worker, pendaftaran, dan wadah tiruan (peristiwa digerakkan oleh tes).
import { describe, expect, it, vi } from 'vitest';
import { PwaService, wadahDariJendela, type PekerjaPwa, type PendaftaranPwa, type WadahPekerja } from './pwa.service';

/** Service worker tiruan: tes mengganti `state` lalu memanggil `ubah()`. */
class PekerjaTiruan implements PekerjaPwa {
  pendengar: (() => void)[] = [];
  pesan: unknown[] = [];
  constructor(public state: string) {}
  addEventListener(_jenis: 'statechange', f: () => void): void { this.pendengar.push(f); }
  postMessage(p: unknown): void { this.pesan.push(p); }
  /** Mengganti state dan memberi tahu pendengar. */
  ubah(state: string): void { this.state = state; for (const f of this.pendengar) f(); }
}

/** Pendaftaran tiruan. */
class PendaftaranTiruan implements PendaftaranPwa {
  updatefound: (() => void)[] = [];
  update = vi.fn(() => Promise.resolve());
  constructor(public installing: PekerjaTiruan | null = null, public waiting: PekerjaTiruan | null = null, public active: PekerjaTiruan | null = null) {}
  addEventListener(_jenis: 'updatefound', f: () => void): void { this.updatefound.push(f); }
  /** Menjalankan peristiwa `updatefound` dengan pekerja baru yang sedang dipasang. */
  temukan(baru: PekerjaTiruan): void { this.installing = baru; for (const f of this.updatefound) f(); }
}

/** Wadah tiruan yang mengembalikan pendaftaran yang diberikan. */
class WadahTiruan implements WadahPekerja {
  controller: unknown = null;
  terdaftar: string[] = [];
  gantiPengendali: (() => void)[] = [];
  constructor(private readonly daftar: PendaftaranTiruan | Error) {}
  register(url: string): Promise<PendaftaranPwa> {
    this.terdaftar.push(url);
    return this.daftar instanceof Error ? Promise.reject(this.daftar) : Promise.resolve(this.daftar);
  }
  addEventListener(_jenis: 'controllerchange', f: () => void): void { this.gantiPengendali.push(f); }
  /** Versi baru mengambil alih halaman. */
  ambilAlih(): void { this.controller = {}; for (const f of this.gantiPengendali) f(); }
}

/** Dokumen tiruan: tes menyalakan `visibilitychange`. */
function dokumenTiruan(): { dokumen: { addEventListener: (j: string, f: () => void) => void; visibilityState: 'visible' | 'hidden' }; picu: () => void } {
  const f: (() => void)[] = [];
  const dokumen = { addEventListener: (_j: string, p: () => void) => { f.push(p); }, visibilityState: 'visible' as 'visible' | 'hidden' };
  return { dokumen, picu: () => { for (const p of f) p(); } };
}

/** Mencatat tiap perubahan status. */
function catat(pwa: PwaService): string[] {
  const c: string[] = [];
  pwa.subscribe(() => c.push(pwa.status));
  return c;
}

describe('PwaService: pemasangan pertama', () => {
  it('browser tanpa service worker: tidak aktif dan tidak ada yang terjadi', async () => {
    const pwa = new PwaService({ wadah: null });
    await pwa.mulai();
    expect(pwa.status).toBe('tidak-aktif');
    pwa.perbarui();
    expect(pwa.status).toBe('tidak-aktif');
  });

  it('mendaftarkan sw.js lalu status menjadi siap-offline saat pemasangan selesai', async () => {
    const pekerja = new PekerjaTiruan('installing');
    const wadah = new WadahTiruan(new PendaftaranTiruan(pekerja));
    const pwa = new PwaService({ wadah, dokumen: null });
    const c = catat(pwa);
    await pwa.mulai();
    expect(wadah.terdaftar).toEqual(['./sw.js']);
    expect(pwa.status).toBe('mendaftar');
    pekerja.ubah('installed'); // kunjungan pertama: belum ada pengendali, jadi ini bukan "versi baru"
    expect(pwa.status).toBe('siap-offline');
    pekerja.ubah('activated');
    expect(pwa.status).toBe('siap-offline');
    expect(c).toEqual(['mendaftar', 'siap-offline']);
  });

  it('kunjungan berikutnya dengan service worker aktif: langsung siap-offline', async () => {
    const wadah = new WadahTiruan(new PendaftaranTiruan(null, null, new PekerjaTiruan('activated')));
    wadah.controller = {};
    const pwa = new PwaService({ wadah, dokumen: null });
    await pwa.mulai();
    expect(pwa.status).toBe('siap-offline');
  });

  it('gagal mendaftar (mis. alamat tidak aman): kembali tidak-aktif tanpa galat', async () => {
    const pwa = new PwaService({ wadah: new WadahTiruan(new Error('SecurityError')), dokumen: null });
    await expect(pwa.mulai()).resolves.toBeUndefined();
    expect(pwa.status).toBe('tidak-aktif');
  });

  it('mulai dua kali hanya mendaftar sekali', async () => {
    const wadah = new WadahTiruan(new PendaftaranTiruan(null, null, new PekerjaTiruan('activated')));
    const pwa = new PwaService({ wadah, dokumen: null });
    await pwa.mulai();
    await pwa.mulai();
    expect(wadah.terdaftar).toHaveLength(1);
  });
});

describe('PwaService: versi baru', () => {
  /** PWA yang sudah siap-offline dengan pengendali, siap menerima versi baru. */
  async function siap(opsi: { muatUlang?: () => void; dokumen?: ReturnType<typeof dokumenTiruan>['dokumen'] } = {}) {
    const daftar = new PendaftaranTiruan(null, null, new PekerjaTiruan('activated'));
    const wadah = new WadahTiruan(daftar);
    wadah.controller = {};
    const muatUlang = opsi.muatUlang ?? vi.fn();
    const pwa = new PwaService({ wadah, muatUlang, dokumen: opsi.dokumen ?? null });
    await pwa.mulai();
    return { pwa, daftar, wadah, muatUlang };
  }

  it('versi baru yang selesai diunduh membuat status pembaruan', async () => {
    const { pwa, daftar } = await siap();
    const baru = new PekerjaTiruan('installing');
    daftar.temukan(baru);
    expect(pwa.status).toBe('siap-offline');
    baru.ubah('installed');
    expect(pwa.status).toBe('pembaruan');
  });

  it('versi baru yang sudah menunggu saat halaman dibuka langsung dikenali', async () => {
    const daftar = new PendaftaranTiruan(null, new PekerjaTiruan('installed'), new PekerjaTiruan('activated'));
    const wadah = new WadahTiruan(daftar);
    wadah.controller = {};
    const pwa = new PwaService({ wadah, dokumen: null });
    await pwa.mulai();
    expect(pwa.status).toBe('pembaruan');
  });

  it('Perbarui sekarang: pesan LEWATI_TUNGGU dikirim, dan halaman dimuat ulang HANYA setelah versi baru mengambil alih', async () => {
    const { pwa, daftar, wadah, muatUlang } = await siap();
    const baru = new PekerjaTiruan('installing');
    daftar.temukan(baru);
    baru.ubah('installed');
    daftar.waiting = baru;
    pwa.perbarui();
    expect(baru.pesan).toEqual([{ type: 'LEWATI_TUNGGU' }]);
    expect(muatUlang).not.toHaveBeenCalled();
    wadah.ambilAlih();
    expect(muatUlang).toHaveBeenCalledTimes(1);
  });

  it('pengendali berganti tanpa diminta pelajar (mis. pemasangan pertama mengambil alih): tidak memuat ulang', async () => {
    const { wadah, muatUlang } = await siap();
    wadah.ambilAlih();
    expect(muatUlang).not.toHaveBeenCalled();
  });

  it('Perbarui sekarang tanpa versi yang menunggu tidak berbuat apa-apa', async () => {
    const { pwa, wadah, muatUlang } = await siap();
    pwa.perbarui();
    wadah.ambilAlih();
    expect(muatUlang).not.toHaveBeenCalled();
  });

  it('versi baru diperiksa lagi saat halaman kembali terlihat, bukan saat tersembunyi; galat pemeriksaan diabaikan', async () => {
    const { dokumen, picu } = dokumenTiruan();
    const { daftar } = await siap({ dokumen });
    dokumen.visibilityState = 'hidden';
    picu();
    expect(daftar.update).not.toHaveBeenCalled();
    dokumen.visibilityState = 'visible';
    picu();
    expect(daftar.update).toHaveBeenCalledTimes(1);
    daftar.update.mockRejectedValueOnce(new Error('offline'));
    picu();
    await Promise.resolve();
    expect(daftar.update).toHaveBeenCalledTimes(2);
  });
});

describe('wadahDariJendela', () => {
  it('mengambil navigator.serviceWorker; jendela tanpa navigator memberi null', () => {
    const sw = {} as WadahPekerja;
    expect(wadahDariJendela({ navigator: { serviceWorker: sw } } as unknown as Window)).toBe(sw);
    expect(wadahDariJendela({ navigator: {} } as unknown as Window)).toBeNull();
    expect(wadahDariJendela({} as Window)).toBeNull();
  });
});
