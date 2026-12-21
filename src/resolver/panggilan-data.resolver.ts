// Pemuat data Video Call: `data/panggilan.json` dan `data/cerita_vc.json` (sekali, lalu disimpan) beserta pemeriksaan bentuk.
import { periksaCeritaPanjang, periksaPanggilan, type DaftarCerita, type DataPanggilan } from '@base/entity/panggilan.model';
import { environment } from '@env/environment';
import { CourseLoadError, type DataFetcher } from './course.resolver';

/** Pengambil bawaan: `fetch` ke folder `data/`. */
const fetchJson: DataFetcher = async (url) => {
  const res = await fetch(url);
  if (!res.ok) throw new CourseLoadError(`Data Video Call tidak bisa dimuat (${res.status}): ${url}`);
  return res.json();
};

/** Data yang sudah dimuat. */
let cache: { data: DataPanggilan; cerita: DaftarCerita } | null = null;

/** Mengosongkan cache (untuk tes). */
export function clearPanggilanCache(): void {
  cache = null;
}

/** Alamat satu berkas data relatif terhadap halaman. */
export function panggilanUrl(nama: 'panggilan.json' | 'panggilan_ja.json' | 'cerita_vc.json'): string {
  return `${import.meta.env?.BASE_URL ?? './'}${environment.folderData}${nama}`;
}

/** Memuat data Video Call (dari cache bila sudah pernah). Gagal memuat melempar galat; hasil gagal tidak disimpan. */
export async function loadPanggilan(fetcher: DataFetcher = fetchJson): Promise<{ data: DataPanggilan; cerita: DaftarCerita }> {
  if (cache) return cache;
  const [data, jepang, cerita] = await Promise.all([
    fetcher(panggilanUrl('panggilan.json')),
    fetcher(panggilanUrl('panggilan_ja.json')),
    fetcher(panggilanUrl('cerita_vc.json')),
  ]);
  cache = { data: periksaPanggilan(data, jepang), cerita: periksaCeritaPanjang(cerita) };
  return cache;
}
