// Pemuat tabel pinyin: mengambil `data/pinyin.json` (sekali, lalu disimpan) dan memeriksa bentuknya.
import { PinyinTable, periksaPinyin } from '@base/entity/pinyin-table.model';
import { environment } from '@env/environment';
import { CourseLoadError, type DataFetcher } from './course.resolver';

/** Pengambil bawaan: `fetch` ke folder `data/`. */
const fetchJson: DataFetcher = async (url) => {
  const res = await fetch(url);
  if (!res.ok) throw new CourseLoadError(`Tabel pinyin tidak bisa dimuat (${res.status}): ${url}`);
  return res.json();
};

/** Tabel yang sudah dimuat. */
let cache: PinyinTable | null = null;

/** Mengosongkan cache (untuk tes). */
export function clearPinyinCache(): void {
  cache = null;
}

/** Alamat berkas tabel pinyin relatif terhadap halaman. */
export function pinyinUrl(): string {
  return `${import.meta.env?.BASE_URL ?? './'}${environment.folderData}pinyin.json`;
}

/** Memuat tabel pinyin (dari cache bila sudah pernah dimuat). Gagal memuat melempar galat; hasil gagal tidak disimpan. */
export async function loadPinyin(fetcher: DataFetcher = fetchJson): Promise<PinyinTable> {
  if (cache) return cache;
  const tabel = new PinyinTable(periksaPinyin(await fetcher(pinyinUrl())).suku);
  cache = tabel;
  return tabel;
}
