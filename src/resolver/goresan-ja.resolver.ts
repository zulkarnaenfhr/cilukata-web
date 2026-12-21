// Pemuat goresan Jepang (`data/goresan_ja.json`, sekitar 2 MB). Berkas diambil saat latihan menulis Jepang dibuka,
// lalu diingat di memori untuk sesi ini. Service worker menyimpannya saat pertama dipakai (seperti kamus Jepang).
import { FORMAT_GORESAN_JA, type BerkasGoresanJa } from '@base/entity/goresan-ja.model';
import { environment } from '@env/environment';
import { CourseLoadError, type DataFetcher } from './course.resolver';

/** Pengambil bawaan: `fetch`. */
const fetchJson: DataFetcher = async (url) => {
  const res = await fetch(url);
  if (!res.ok) throw new CourseLoadError(`Goresan Jepang tidak bisa dimuat (${res.status}): ${url}`);
  return res.json();
};

/** Alamat berkas goresan Jepang relatif terhadap halaman. */
export function goresanJepangUrl(): string {
  return `${import.meta.env?.BASE_URL ?? './'}${environment.folderData}goresan_ja.json`;
}

/** Pemuat dengan simpanan di memori. Satu per sesi. */
export class PemuatGoresanJepang {
  private janji: Promise<BerkasGoresanJa> | null = null;

  constructor(private readonly fetcher: DataFetcher = fetchJson) {}

  /** Seluruh berkas goresan, diambil sekali; galat tidak disimpan. */
  muat(): Promise<BerkasGoresanJa> {
    this.janji ??= this.fetcher(goresanJepangUrl()).then((d) => {
      const b = d as BerkasGoresanJa | null;
      if (!b || b.format !== FORMAT_GORESAN_JA || !b.huruf || typeof b.huruf !== 'object') {
        throw new CourseLoadError('Berkas goresan Jepang tidak valid');
      }
      return b;
    });
    this.janji.catch(() => { this.janji = null; });
    return this.janji;
  }
}
