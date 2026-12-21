// Pemuat kamus Jepang (`data/kamus_ja.json`, sekitar 2,5 MB). Berkas diambil saat tab Kamus Jepang dibuka, lalu
// diingat di memori untuk sesi ini. Tidak ikut pra-simpan offline; kegagalan tidak diingat, jadi bisa dicoba lagi.
import { bacaKataJepang, type BerkasKamusJepang, type EntriKataJepang } from '@base/entity/kamus-jepang.model';
import { environment } from '@env/environment';
import { CourseLoadError, type DataFetcher } from './course.resolver';

/** Pengambil bawaan: `fetch`. */
const fetchJson: DataFetcher = async (url) => {
  const res = await fetch(url);
  if (!res.ok) throw new CourseLoadError(`Kamus Jepang tidak bisa dimuat (${res.status}): ${url}`);
  return res.json();
};

/** Alamat berkas kamus Jepang relatif terhadap halaman. */
export function kamusJepangUrl(): string {
  return `${import.meta.env?.BASE_URL ?? './'}${environment.folderData}kamus_ja.json`;
}

/** Pemuat dengan simpanan di memori. Satu per sesi. */
export class PemuatKamusJepang {
  private janji: Promise<EntriKataJepang[]> | null = null;

  constructor(private readonly fetcher: DataFetcher = fetchJson) {}

  /** Seluruh kata Jepang, diambil sekali; galat tidak disimpan. */
  muat(): Promise<EntriKataJepang[]> {
    this.janji ??= this.fetcher(kamusJepangUrl()).then((d) => {
      const b = d as BerkasKamusJepang | null;
      if (!b || b.format !== 1 || !Array.isArray(b.kata)) throw new CourseLoadError('Berkas kamus Jepang tidak valid');
      return b.kata.map(bacaKataJepang);
    });
    this.janji.catch(() => { this.janji = null; });
    return this.janji;
  }
}
