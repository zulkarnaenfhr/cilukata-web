// Akun pengguna: menyimpan sesi masuk di perangkat dan menyamakan kemajuan dengan akun.
// Aturan utama: kemajuan tidak pernah tertimpa diam-diam. Bila akun dan perangkat sama-sama berubah, pengguna memilih.
// Kemajuan milik akun lain di perangkat yang sama tidak ikut pindah ke akun yang baru masuk.
// Nama, pengaturan, dan suara tidak pernah dikirim.
import { AkunError, type AkunPort, type GalatAkun, type RingkasanKemajuan, type StatusSimpan } from '@base/entity/akun.model';
import { DEFAULT_NAME } from '@base/entity/learner-name.model';
import type { KeyValueStore } from '@base/security/storage.service';
import { storageKey, VersionedStore } from '@base/security/versioned-store.service';
import type { ServerAkun, SesiAkun } from './akun-server.service';
import { validateTulisan, type LibraryStore } from './library-store.service';
import { validateProgress, type ProgressData, type ProgressStore } from './progress-store.service';

/** Penanda isi simpanan online dari versi web. */
const PENANDA = 'cilukata-web';
/** Kolom kemajuan yang ikut ke akun (hanya data belajar). */
const KOLOM = ['completed', 'skipped', 'xp', 'streak', 'lastStudyKey', 'dailyXP', 'mistakes', 'examBest', 'vocab', 'callsDone', 'stories', 'listened'] as const;
/** Jeda sesudah perubahan terakhir sebelum menyimpan (md). */
export const JEDA_SIMPAN = 2000;
/** Token diperpanjang bila sisa umurnya kurang dari ini (md). */
const SISA_TOKEN = 60_000;
/** Nonce disimpan di sini selama pengguna berada di halaman Google. */
const KUNCI_NONCE = storageKey('akun-google');

/** Yang disimpan di perangkat (`cilukata.akun.v1`). */
interface DataAkun {
  sesi: SesiAkun | null;
  /** Pengenal perangkat ini untuk server. */
  perangkat: string;
  /** Akun pemilik kemajuan yang ada di perangkat; null bila belum pernah masuk. */
  pemilik: string | null;
  /** Sidik isi yang terakhir sama antara perangkat dan akun. */
  jejak: string | null;
}

/** Isi simpanan online. */
interface Muatan {
  aplikasi: typeof PENANDA;
  format: 1;
  progress: Partial<ProgressData>;
  pustaka: ReturnType<LibraryStore['snapshot']>;
}

const teksAtauNull = (v: unknown): string | null => (typeof v === 'string' ? v : null);

/** Memeriksa data tersimpan; sesi yang tidak lengkap dianggap belum masuk. */
function validasi(raw: unknown): DataAkun | null {
  if (typeof raw !== 'object' || raw === null) return null;
  const d = raw as Record<string, unknown>;
  if (typeof d.perangkat !== 'string' || d.perangkat === '') return null;
  const s = d.sesi as Record<string, unknown> | null | undefined;
  const sesi = s && typeof s.accessToken === 'string' && typeof s.refreshToken === 'string' && typeof s.userId === 'string' && typeof s.expiresAt === 'number' && typeof s.email === 'string'
    ? { accessToken: s.accessToken, refreshToken: s.refreshToken, userId: s.userId, expiresAt: s.expiresAt, email: s.email }
    : null;
  return { sesi, perangkat: d.perangkat, pemilik: teksAtauNull(d.pemilik), jejak: teksAtauNull(d.jejak) };
}

/** JSON dengan urutan kunci tetap (database mengubah urutannya). */
function teksTetap(v: unknown): string {
  if (Array.isArray(v)) return `[${v.map(teksTetap).join(',')}]`;
  if (typeof v !== 'object' || v === null) return JSON.stringify(v) ?? 'null';
  const o = v as Record<string, unknown>;
  return `{${Object.keys(o).filter((k) => o[k] !== undefined).sort().map((k) => `${JSON.stringify(k)}:${teksTetap(o[k])}`).join(',')}}`;
}

/** Sidik pendek sebuah isi (FNV-1a dan panjang). */
export function sidik(v: unknown): string {
  const t = teksTetap(v);
  let h = 0x811c9dc5;
  for (let i = 0; i < t.length; i++) h = Math.imul(h ^ t.charCodeAt(i), 0x01000193);
  return `${(h >>> 0).toString(16)}.${t.length}`;
}

/** Belum ada yang dipelajari atau disimpan. */
function kosong(m: Muatan): boolean {
  const p = m.progress;
  const tanpa = (o: object | undefined): boolean => Object.keys(o ?? {}).length === 0;
  return !p.xp && tanpa(p.completed) && tanpa(p.skipped) && tanpa(p.callsDone) && tanpa(p.listened) && tanpa(p.mistakes) && tanpa(p.stories)
    && tanpa(p.vocab) && tanpa(p.examBest) && tanpa(m.pustaka.cards) && tanpa(m.pustaka.writing);
}

function ringkas(m: Muatan): RingkasanKemajuan {
  return { xp: m.progress.xp ?? 0, pelajaran: Object.values(m.progress.completed ?? {}).filter((n) => n > 0).length };
}

/** Pengenal acak untuk perangkat (bentuk UUID). */
export function uuidAcak(): string {
  if (typeof globalThis.crypto?.randomUUID === 'function') return globalThis.crypto.randomUUID();
  return 'xxxxxxxx-xxxx-4xxx-8xxx-xxxxxxxxxxxx'.replace(/x/g, () => Math.floor(Math.random() * 16).toString(16));
}

/** Bagian jendela yang dipantau. */
export interface JendelaAkun {
  addEventListener(jenis: 'online' | 'pagehide', pendengar: () => void): void;
}

/** Bagian browser untuk masuk lewat Google. */
export interface PerambanAkun {
  /** Alamat halaman saat ini. */
  alamat(): string;
  /** Meninggalkan aplikasi ke alamat lain. */
  buka(url: string): void;
  /** Mengganti alamat tanpa memuat ulang (membuang kode sekali pakai). */
  ganti(url: string): void;
}

/** Byte menjadi base64 yang aman untuk alamat. */
const base64Alamat = (b: Uint8Array): string => btoa(String.fromCharCode(...b)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

/** Bahan layanan akun. */
export interface BahanAkun {
  /** false bila pengirim email di server belum dipasang. */
  emailSiap?: boolean;
  server: ServerAkun;
  storage: KeyValueStore;
  progress: ProgressStore;
  library: LibraryStore;
  peramban?: PerambanAkun;
  sekarang?: () => number;
  uuid?: () => string;
}

/** Akun nyata. */
export class AkunService implements AkunPort {
  readonly aktif = true;
  private data: DataAkun;
  private readonly store: VersionedStore<DataAkun>;
  private readonly pendengar = new Set<() => void>();
  private keadaan: StatusSimpan = 'diam';
  private memeriksa = false;
  private galatGoogle: GalatAkun | null = null;
  private tanya: { jauh: Muatan } | null = null;
  private ringkasan: AkunPort['pilihan'] = null;
  /** True sesudah isi perangkat dan akun dipastikan sejalan; baru setelah itu perubahan boleh dikirim. */
  private siap = false;
  private jam: ReturnType<typeof setTimeout> | null = null;
  /** Antrean supaya permintaan ke server tidak saling mendahului. */
  private antre: Promise<unknown> = Promise.resolve();

  constructor(private readonly bahan: BahanAkun) {
    this.store = new VersionedStore<DataAkun>({ key: storageKey('akun'), version: 1, validate: validasi, storage: bahan.storage });
    this.data = this.store.load().data ?? { sesi: null, perangkat: (bahan.uuid ?? uuidAcak)(), pemilik: null, jejak: null };
  }

  get emailSiap(): boolean { return this.bahan.emailSiap ?? true; }
  get masuk(): boolean { return this.data.sesi !== null; }
  get email(): string { return this.data.sesi?.email ?? ''; }
  get status(): StatusSimpan { return this.keadaan; }
  get memuat(): boolean { return this.memeriksa; }
  get pilihan(): AkunPort['pilihan'] { return this.ringkasan; }
  get galatAwal(): GalatAkun | null { return this.galatGoogle; }

  subscribe(listener: () => void): () => void {
    this.pendengar.add(listener);
    return () => this.pendengar.delete(listener);
  }

  private beritahu(): void {
    for (const l of [...this.pendengar]) l();
  }

  private atur(status: StatusSimpan): void {
    if (this.keadaan === status) return;
    this.keadaan = status;
    this.beritahu();
  }

  private tulis(ubah: Partial<DataAkun>): void {
    this.data = { ...this.data, ...ubah };
    this.store.save(this.data);
  }

  /** Mulai memantau perubahan kemajuan, lalu menyamakan dengan akun bila sudah masuk. */
  mulai(win?: JendelaAkun): Promise<void> {
    this.bahan.progress.subscribe(() => this.jadwalkan());
    this.bahan.library.subscribe(() => this.jadwalkan());
    win?.addEventListener('online', () => { void (this.siap ? this.simpanSekarang() : this.selaraskan()); });
    win?.addEventListener('pagehide', () => { if (this.jam !== null) void this.simpanSekarang(); });
    return this.pulangDariGoogle() ?? this.selaraskan();
  }

  // MARK: Google

  async masukGoogle(): Promise<void> {
    const { server, storage, peramban } = this.bahan;
    if (!peramban) throw new AkunError('server');
    // Diperiksa dulu supaya pengguna tidak terdampar di halaman galat Supabase (atau galat browser saat tanpa internet).
    if (!await server.googleAktif()) throw new AkunError('googleMati');
    // Google hanya diberi SHA-256-nya; Supabase mencocokkannya dengan nonce asli, jadi token titipan orang lain ditolak.
    const nonce = base64Alamat(globalThis.crypto.getRandomValues(new Uint8Array(48)));
    const sidikNonce = [...new Uint8Array(await globalThis.crypto.subtle.digest('SHA-256', new TextEncoder().encode(nonce)))]
      .map((b) => b.toString(16).padStart(2, '0')).join('');
    storage.setItem(KUNCI_NONCE, nonce);
    this.galatGoogle = null;
    // Folder aplikasi, tanpa `index.html`: Google hanya menerima alamat yang terdaftar persis.
    peramban.buka(server.alamatGoogle(new URL('./', peramban.alamat()).href, sidikNonce));
  }

  /** Menyelesaikan masuk bila halaman ini dibuka sebagai balasan dari Google; null bila bukan. */
  private pulangDariGoogle(): Promise<void> | null {
    const { server, storage, peramban } = this.bahan;
    const nonce = storage.getItem(KUNCI_NONCE);
    if (!peramban || !nonce) return null;
    const url = new URL(peramban.alamat());
    // Balasan Google ada di belakang `#`: `id_token` bila berhasil, `error` bila batal.
    const balasan = new URLSearchParams(url.hash.slice(1));
    const token = balasan.get('id_token');
    if (!token && !balasan.has('error')) return null;
    storage.removeItem(KUNCI_NONCE);
    url.hash = '';
    peramban.ganti(url.toString());
    if (!token) {
      this.galatGoogle = 'googleGagal';
      this.beritahu();
      return this.selaraskan();
    }
    // Ditandai sebelum menunggu apa pun, supaya layar masuk tidak sempat muncul.
    this.memeriksa = true;
    this.beritahu();
    return server.tukarToken(token, nonce).then(
      (sesi) => this.terima(sesi),
      (galat: unknown) => {
        this.galatGoogle = galat instanceof AkunError && galat.jenis === 'offline' ? 'offline' : 'googleGagal';
        this.memeriksa = false;
        this.beritahu();
      },
    );
  }

  segarkan(): void {
    const baru = this.store.loadBerubah();
    if (!baru) return;
    const ganti = baru.sesi?.userId !== this.data.sesi?.userId;
    this.data = baru;
    if (!ganti) return;
    this.siap = false;
    this.tanya = null;
    this.ringkasan = null;
    this.keadaan = 'diam';
    this.beritahu();
  }

  // MARK: Masuk

  private async terima(sesi: SesiAkun): Promise<void> {
    this.galatGoogle = null;
    this.tulis({ sesi });
    this.memeriksa = true;
    this.beritahu();
    try {
      await this.selaraskan();
    } finally {
      this.memeriksa = false;
      this.beritahu();
    }
  }

  async daftar(email: string, sandi: string): Promise<'masuk' | 'kode'> {
    const sesi = await this.bahan.server.daftar(email, sandi);
    if (!sesi) return 'kode';
    await this.terima(sesi);
    return 'masuk';
  }

  async masukSandi(email: string, sandi: string): Promise<void> { await this.terima(await this.bahan.server.masuk(email, sandi)); }
  async kirimUlang(email: string): Promise<void> { await this.bahan.server.kirimUlang(email); }
  async konfirmasi(email: string, kode: string): Promise<void> { await this.terima(await this.bahan.server.verifikasi(email, kode, 'signup')); }
  async lupa(email: string): Promise<void> { await this.bahan.server.lupa(email); }

  async gantiSandi(email: string, kode: string, sandi: string): Promise<void> {
    const sesi = await this.bahan.server.verifikasi(email, kode, 'recovery');
    await this.bahan.server.setSandi(sandi, sesi.accessToken);
    await this.terima(sesi);
  }

  /** Sesi tidak berlaku lagi: kemajuan di perangkat tetap, pengguna diminta masuk lagi. */
  private lepas(ubah: Partial<DataAkun> = {}): void {
    if (this.jam !== null) clearTimeout(this.jam);
    this.jam = null;
    this.siap = false;
    this.tanya = null;
    this.ringkasan = null;
    this.keadaan = 'diam';
    this.tulis({ sesi: null, ...ubah });
    this.beritahu();
  }

  /** Token yang masih berlaku. */
  private async token(): Promise<string> {
    this.data = this.store.loadBerubah() ?? this.data; // tab lain mungkin sudah memperpanjang
    const sesi = this.data.sesi;
    if (!sesi) throw new AkunError('sesiHabis');
    if (sesi.expiresAt - (this.bahan.sekarang ?? Date.now)() > SISA_TOKEN) return sesi.accessToken;
    const baru = await this.bahan.server.perpanjang(sesi.refreshToken);
    this.tulis({ sesi: { ...baru, email: baru.email || sesi.email } });
    return baru.accessToken;
  }

  // MARK: Kemajuan

  private muatan(): Muatan {
    const semua = this.bahan.progress.snapshot();
    const progress = Object.fromEntries(KOLOM.map((k) => [k, semua[k]])) as Partial<ProgressData>;
    return { aplikasi: PENANDA, format: 1, progress, pustaka: this.bahan.library.snapshot() };
  }

  /** Isi akun yang sah, atau null bila bukan simpanan versi web. */
  private bacaJauh(raw: unknown): Muatan | null {
    const m = raw as Partial<Muatan> | null;
    if (!m || m.aplikasi !== PENANDA || m.format !== 1 || typeof m.progress !== 'object' || m.progress === null) return null;
    const pustaka = validateTulisan(m.pustaka);
    const progress = validateProgress({ ...this.bahan.progress.snapshot(), ...m.progress });
    if (!pustaka || !progress) return null;
    return { aplikasi: PENANDA, format: 1, progress: m.progress, pustaka };
  }

  /** Mengganti kemajuan di perangkat dengan isi akun; nama dan pengaturan tetap. */
  private terapkan(m: Muatan): void {
    const gabung = validateProgress({ ...this.bahan.progress.snapshot(), ...m.progress });
    if (!gabung) return;
    this.bahan.progress.replaceAll(gabung);
    this.bahan.library.replaceAll(m.pustaka);
  }

  /** Mengosongkan kemajuan dan nama milik akun lain. */
  private kosongkan(): void {
    this.bahan.progress.resetAll();
    this.bahan.progress.setUserName(DEFAULT_NAME);
    this.bahan.progress.setChineseName('');
    this.bahan.library.reset();
  }

  private berurutan<T>(kerja: () => Promise<T>): Promise<T> {
    const hasil = this.antre.then(kerja, kerja);
    this.antre = hasil.catch(() => {});
    return hasil;
  }

  private gagal(galat: unknown): void {
    if (galat instanceof AkunError && galat.jenis === 'sesiHabis') { this.lepas(); return; }
    this.atur('tertunda');
  }

  /** Memastikan perangkat dan akun sejalan. */
  private selaraskan(): Promise<void> {
    return this.berurutan(async () => {
      const userId = this.data.sesi?.userId;
      if (!userId) return;
      this.siap = false;
      try {
        const { server } = this.bahan;
        const mentah = await server.muat(this.data.perangkat, false, await this.token());
        const jauh = mentah === null ? null : this.bacaJauh(mentah);
        if (mentah !== null && !jauh) { this.atur('asing'); return; }
        const milikLain = this.data.pemilik !== null && this.data.pemilik !== userId;
        if (milikLain) {
          this.tulis({ pemilik: userId, jejak: null });
          if (jauh) this.terapkan(jauh);
          else this.kosongkan();
        }
        const lokal = this.muatan();
        if (jauh) {
          const sLokal = sidik(lokal);
          const sJauh = sidik(jauh);
          const sama = milikLain || sLokal === sJauh;
          if (!sama && !kosong(lokal) && !kosong(jauh) && this.data.jejak !== sLokal && this.data.jejak !== sJauh) {
            this.tanya = { jauh };
            this.ringkasan = { akun: ringkas(jauh), perangkat: ringkas(lokal) };
            this.beritahu();
            return;
          }
          await server.muat(this.data.perangkat, true, await this.token());
          if (!sama && (this.data.jejak === sLokal || (kosong(lokal) && this.data.jejak !== sJauh))) this.terapkan(jauh);
          // Perangkat yang lebih baru (atau akun yang masih kosong) dikirim di `kirim`.
          this.tulis({ pemilik: userId, jejak: sJauh });
        } else {
          this.tulis({ pemilik: userId, jejak: null });
        }
        this.siap = true;
        await this.kirim(!jauh);
      } catch (galat) {
        this.gagal(galat);
      }
    });
  }

  /** Mengirim isi perangkat bila berbeda dari yang terakhir sama. */
  private async kirim(baru: boolean): Promise<void> {
    if (!this.siap) return;
    const isi = this.muatan();
    const s = sidik(isi);
    if (!baru && s === this.data.jejak) { this.atur('tersimpan'); return; }
    this.atur('menyimpan');
    const hasil = await this.bahan.server.simpan(this.data.perangkat, isi, baru, await this.token());
    if (hasil === 'ok') { this.tulis({ jejak: s }); this.atur('tersimpan'); return; }
    this.siap = false;
    if (hasil === 'moved') { this.atur('pindah'); return; }
    this.lepas(); // datanya atau akunnya sudah tidak ada
  }

  private jadwalkan(): void {
    if (!this.siap) return;
    if (this.jam !== null) clearTimeout(this.jam);
    this.jam = setTimeout(() => { void this.simpanSekarang(); }, JEDA_SIMPAN);
  }

  /** Menyimpan tanpa menunggu jeda. */
  simpanSekarang(): Promise<void> {
    if (this.jam !== null) clearTimeout(this.jam);
    this.jam = null;
    return this.berurutan(async () => {
      try { await this.kirim(false); } catch (galat) { this.gagal(galat); }
    });
  }

  async pilih(sumber: 'akun' | 'perangkat'): Promise<void> {
    const tanya = this.tanya;
    const userId = this.data.sesi?.userId;
    if (!tanya || !userId) return;
    await this.berurutan(async () => {
      try {
        await this.bahan.server.muat(this.data.perangkat, true, await this.token());
        this.tanya = null;
        this.ringkasan = null;
        if (sumber === 'akun') this.terapkan(tanya.jauh);
        this.tulis({ pemilik: userId, jejak: sidik(tanya.jauh) });
        this.siap = true;
        this.beritahu();
        await this.kirim(false);
      } catch (galat) {
        this.gagal(galat);
        throw galat;
      }
    });
  }

  pakaiDiSini(): Promise<void> { return this.selaraskan(); }

  async keluar(paksa = false): Promise<boolean> {
    if (!paksa) {
      if (this.siap) await this.simpanSekarang();
      const belum = this.data.sesi !== null && sidik(this.muatan()) !== this.data.jejak && !kosong(this.muatan());
      if (belum) return false;
    }
    try { await this.bahan.server.keluar(await this.token()); } catch { /* token di perangkat tetap dibuang */ }
    this.lepas();
    return true;
  }

  async hapus(): Promise<void> {
    await this.bahan.server.hapus(await this.token());
    this.lepas({ pemilik: null, jejak: null });
  }
}
