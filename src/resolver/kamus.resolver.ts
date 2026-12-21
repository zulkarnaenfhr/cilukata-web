// Pemuat potongan kamus dari `data/kamus/`. Kamus berukuran puluhan MB, jadi tiap potongan baru diambil saat
// dibutuhkan, disimpan di memori, dan (di browser) disimpan service worker untuk dipakai lagi tanpa internet.
// Alamat potongan membawa `?v=<versi data>` dari daftar isi, jadi potongan lama dan baru tidak tercampur.
// Jalur pelajaran tidak memakai berkas ini.
import { FOLDER_KAMUS, type IndeksKamus } from '@base/entity/kamus.model';
import { environment } from '@env/environment';
import { CourseLoadError, type DataFetcher } from './course.resolver';

/** Pengambil bawaan: `fetch`. */
const fetchJson: DataFetcher = async (url) => {
  const res = await fetch(url);
  if (!res.ok) throw new CourseLoadError(`Kamus tidak bisa dimuat (${res.status}): ${url}`);
  return res.json();
};

/** Alamat berkas kamus relatif terhadap halaman. */
export function kamusUrl(nama: string): string {
  return `${import.meta.env?.BASE_URL ?? './'}${environment.folderData}${FOLDER_KAMUS}${nama}`;
}

/** Pemuat potongan kamus dengan simpanan di memori. Satu per sesi. */
export class PemuatKamus {
  private daftarIsi: Promise<IndeksKamus> | null = null;
  private readonly berkas = new Map<string, Promise<unknown>>();

  constructor(private readonly fetcher: DataFetcher = fetchJson) {}

  /** Daftar isi kamus (diambil sekali). */
  indeks(): Promise<IndeksKamus> {
    this.daftarIsi ??= this.fetcher(kamusUrl('indeks.json')).then((d) => {
      const i = d as IndeksKamus | null;
      if (!i || typeof i.versi !== 'string' || !Array.isArray(i.py) || !Array.isArray(i.huruf)) throw new CourseLoadError('Daftar isi kamus tidak valid');
      return i;
    });
    this.daftarIsi.catch(() => { this.daftarIsi = null; });
    return this.daftarIsi;
  }

  /** Satu potongan, mis. `py/003.json`. Kegagalan tidak disimpan, jadi bisa dicoba lagi. */
  ambil<T>(nama: string): Promise<T> {
    let janji = this.berkas.get(nama);
    if (!janji) {
      janji = this.indeks().then((i) => this.fetcher(`${kamusUrl(nama)}?v=${i.versi}`));
      this.berkas.set(nama, janji);
      janji.catch(() => { this.berkas.delete(nama); });
    }
    return janji as Promise<T>;
  }
}
