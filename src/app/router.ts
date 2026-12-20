// Router sederhana berbasis alamat `#/rute`. Tiap rute membuat satu layar; layar lama dibersihkan
// sebelum yang baru dipasang. Alamat berbasis hash dipilih supaya hasil bangun bisa ditaruh di folder mana pun
// dan tombol kembali browser tetap bekerja.
import { el, isi } from '@base/helper/util/dom.util';

/** Satu layar: elemen yang dipasang dan fungsi pembersih (mematikan pendengar dan penghitung waktu). */
export interface Layar {
  el: HTMLElement;
  /** Judul tab browser tanpa nama aplikasi. */
  judul?: string;
  destroy?: () => void;
  /** Dipanggil sekali setelah `el` terpasang di halaman (mis. untuk menggulir ke tempat tertentu). */
  dipasang?: () => void;
}

/** Parameter rute, mis. `{ id: "b1-u1-l1" }` untuk `/pelajaran/:id`. */
export type ParamRute = Record<string, string>;

/** Pembuat layar untuk satu rute. Boleh async (mis. menunggu materi dimuat). */
export type PembuatLayar = (param: ParamRute, router: Router) => Layar | Promise<Layar>;

/** Satu rute: pola seperti `/pelajaran/:id`. */
export interface Rute {
  pola: string;
  buat: PembuatLayar;
}

/** Memecah alamat menjadi bagian tanpa garis miring di ujung. */
function bagian(path: string): string[] {
  return path.split('/').filter((b) => b !== '');
}

/** Mencocokkan alamat dengan pola; mengembalikan parameter atau null. Bagian `:nama` ditangkap. */
export function cocokkan(pola: string, path: string): ParamRute | null {
  const p = bagian(pola);
  const a = bagian(path);
  if (p.length !== a.length) return null;
  const param: ParamRute = {};
  for (let i = 0; i < p.length; i++) {
    const bagianPola = p[i]!;
    const bagianAlamat = a[i]!;
    if (bagianPola.startsWith(':')) {
      try {
        param[bagianPola.slice(1)] = decodeURIComponent(bagianAlamat);
      } catch {
        return null; // alamat rusak, mis. "%E0%A4%A"
      }
    } else if (bagianPola !== bagianAlamat) {
      return null;
    }
  }
  return param;
}

/** Alamat dari hash: "#/peta" menjadi "/peta"; hash kosong menjadi "". */
export function dariHash(hash: string): string {
  const h = hash.startsWith('#') ? hash.slice(1) : hash;
  return h === '' ? '' : h.startsWith('/') ? h : '/' + h;
}

/** Router: mendengarkan `hashchange` dan memasang layar ke elemen akar. */
export class Router {
  /** Selesai bila layar terakhir sudah terpasang (untuk tes dan untuk menunggu pemuatan). */
  ready: Promise<void> = Promise.resolve();
  private layar: Layar | null = null;
  private nomor = 0;
  /** Alamat layar yang sedang tampil (kejadian `hashchange` untuk alamat yang sama diabaikan). */
  private terakhir: string | null = null;
  private readonly pendengar = (): void => { if (this.path !== this.terakhir) this.muatUlang(); };

  /**
   * @param akar elemen tempat layar dipasang
   * @param rute daftar rute; yang pertama cocok dipakai
   * @param bawaan alamat bila hash kosong
   * @param win jendela (tes memberi jsdom)
   */
  constructor(
    private readonly akar: HTMLElement,
    private readonly rute: readonly Rute[],
    private readonly bawaan = '/peta',
    private readonly win: Window = window,
  ) {}

  /** Mulai mendengarkan perubahan alamat dan memasang layar untuk alamat sekarang. */
  start(): void {
    this.win.addEventListener('hashchange', this.pendengar);
    this.muatUlang();
  }

  /** Membuat layar untuk alamat sekarang dari awal (juga bila alamatnya sama). */
  muatUlang(): void {
    this.ready = this.render();
  }

  /** Berhenti mendengarkan dan membersihkan layar. */
  stop(): void {
    this.win.removeEventListener('hashchange', this.pendengar);
    this.nomor += 1;
    this.terakhir = null;
    this.layar?.destroy?.();
    this.layar = null;
  }

  /** Alamat sekarang, mis. "/peta". */
  get path(): string {
    return dariHash(this.win.location.hash) || this.bawaan;
  }

  /** Pindah ke alamat lain (menambah riwayat). Bila sama dengan sekarang, layar dibuat ulang. */
  go(path: string): void {
    const tujuan = '#' + (path.startsWith('/') ? path : '/' + path);
    if (this.win.location.hash === tujuan) this.muatUlang();
    else this.win.location.hash = tujuan;
  }

  /** Membuat layar untuk alamat sekarang dan menggantikan yang lama. */
  private async render(): Promise<void> {
    const saya = ++this.nomor;
    const path = this.path;
    this.terakhir = path;
    if (dariHash(this.win.location.hash) === '') this.win.history.replaceState(null, '', '#' + path);
    isi(this.akar, el('div', { kelas: 'memuat', role: 'status' }, 'Sebentar, lagi disiapkan...'));
    let layar: Layar;
    try {
      layar = await this.buat(path);
    } catch (galat) {
      layar = this.layarGalat(galat);
    }
    // Pindah alamat lagi selagi menunggu: layar ini sudah tidak dipakai.
    if (saya !== this.nomor) { layar.destroy?.(); return; }
    this.layar?.destroy?.();
    this.layar = layar;
    isi(this.akar, layar.el);
    this.win.document.title = layar.judul ? `${layar.judul} - Cilukata` : 'Cilukata';
    layar.dipasang?.();
    this.fokus(layar.el);
  }

  /** Mencari rute yang cocok; tidak ada berarti layar "tidak ditemukan". */
  private buat(path: string): Layar | Promise<Layar> {
    for (const r of this.rute) {
      const param = cocokkan(r.pola, path);
      if (param) return r.buat(param, this);
    }
    return this.layarTidakAda();
  }

  /** Layar untuk alamat yang tidak dikenal. */
  private layarTidakAda(): Layar {
    const tombol = el('button', { type: 'button', kelas: 'btn btn--utama' }, 'Ke peta belajar');
    tombol.addEventListener('click', () => this.go(this.bawaan));
    return {
      judul: 'Tidak ketemu',
      el: el('main', { kelas: 'layar layar--tengah' },
        el('h1', { tabindex: -1 }, 'Halaman ini ngumpet'),
        el('p', {}, 'Alamatnya tidak ada. Balik ke peta belajar, yuk.'), tombol),
    };
  }

  /** Layar saat membuat layar lain gagal (mis. materi tidak bisa dimuat). */
  private layarGalat(galat: unknown): Layar {
    const tombol = el('button', { type: 'button', kelas: 'btn btn--utama' }, 'Coba lagi');
    tombol.addEventListener('click', () => this.muatUlang());
    const pesan = galat instanceof Error ? galat.message : String(galat);
    return {
      judul: 'Ada masalah',
      el: el('main', { kelas: 'layar layar--tengah' },
        el('h1', { tabindex: -1 }, 'Ups, belum bisa dibuka'),
        el('p', {}, 'Periksa sambunganmu, lalu coba lagi.'),
        el('p', { kelas: 'teks-kedua' }, pesan), tombol),
    };
  }

  /** Memindahkan fokus ke judul layar supaya pembaca layar membacakan layar baru. */
  private fokus(akar: HTMLElement): void {
    const sasaran = akar.querySelector<HTMLElement>('[data-fokus]') ?? akar.querySelector<HTMLElement>('h1');
    if (sasaran) {
      if (!sasaran.hasAttribute('tabindex')) sasaran.setAttribute('tabindex', '-1');
      sasaran.focus({ preventScroll: true });
    }
  }
}
