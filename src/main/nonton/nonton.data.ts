// Nonton (Starlight Radio Club): episode anime untuk latihan menyimak, sama untuk Inggris, Mandarin, dan Jepang.
// Isi episode ada di `@base/constants/nonton/nonton-<bahasa>.json`, gambar tokoh dan latar di `public/anime/`.
// Padanan Inggris untuk teks Indonesianya (menu Inggris) ada di `nonton-inggris.json`, urut episode, kata, dan soalnya.
import type { AppLanguage } from '@base/entity/app-language.model';
import { pesan } from '@base/helper/message/id.message';
import { bahasaTampilan } from '@base/helper/message/tampilan.message';
import { defaultStorage } from '@base/security/storage.service';

export type Raut = 'biasa' | 'senang' | 'kaget' | 'marah' | 'sedih' | 'sombong' | 'tekad' | 'keringat';
export interface Baris { siapa: string; raut: Raut; teks: string; arti: string }
/** Soal pilihan, atau soal isian (`baris` dan `kata`); isian Mandarin/Jepang dipilih dari `kecoh`. */
export interface Soal { tanya?: string; benar?: string; salah?: string[]; bukti?: [number, number]; baris?: number; kata?: string; kecoh?: string[]; kenapa: string }
export interface Episode { nomor: number; judul: string; topik: string; level: string; ringkas: string; latar: string; baris: Baris[]; kosakata: [string, string][]; soal: Soal[] }

/** Episode bahasa itu (dimuat terpisah supaya tidak membebani halaman lain), dengan teks menurut bahasa tampilan. */
export async function muatEpisode(bahasa: AppLanguage): Promise<Episode[]> {
  const m = bahasa === 'english' ? await import('@base/constants/nonton/nonton-en.json')
    : bahasa === 'japanese' ? await import('@base/constants/nonton/nonton-ja.json') : await import('@base/constants/nonton/nonton-zh.json');
  const daftar = m.default as Episode[];
  if (bahasaTampilan() !== 'en') return daftar;
  const padanan = (await import('@base/constants/nonton/nonton-inggris.json')).default;
  // Arti tiap baris = naskah Inggris baris yang sama; kursus Inggris tidak perlu arti.
  const naskah = bahasa === 'english' ? null : (await import('@base/constants/nonton/nonton-en.json')).default;
  return daftar.map((e, n) => {
    const { topik, ringkas, [bahasa]: isi } = padanan[n]!;
    return {
      ...e, topik, ringkas,
      baris: e.baris.map((b, i) => ({ ...b, arti: naskah ? naskah[n]!.baris[i]!.teks : '' })),
      kosakata: e.kosakata.map(([k], i): [string, string] => [k, isi.kosakata[i]!]),
      soal: e.soal.map((s, i) => ({ ...s, kenapa: isi.kenapa[i]! })),
    };
  });
}

type Tokoh = 'sora' | 'kaito' | 'hana' | 'kuroda' | 'mochi';
const NAMA: Record<string, string> = { sora: 'Sora', kaito: 'Kaito', hana: 'Hana', mochi: 'Mochi' };
export const namaTokoh = (siapa: string): string => NAMA[siapa] ?? pesan('nonton.nama.kuroda');
export const aksenTokoh = (siapa: string): string => pesan(`nonton.aksen.${siapa as Tokoh}`);
const LATAR: Record<string, string> = { stasiun: 'station', perpustakaan: 'library', ramen: 'ramen', atap: 'rooftop', pantai: 'beach', festival: 'festival', kelas: 'classroom', observatorium: 'observatory' };
export const RAUT: readonly Raut[] = ['biasa', 'senang', 'kaget', 'marah', 'sedih', 'sombong', 'tekad', 'keringat'];

export const gambarLatar = (latar: string): string => `anime/latar-${LATAR[latar] ?? 'rooftop'}.avif`;
/** Tokoh menurut urutan muncul. */
export const pemeran = (e: Episode): string[] => [...new Set(e.baris.map((b) => b.siapa))];
/** Rentang baris yang memuat jawaban soal. */
export const bukti = (s: Soal): [number, number] => s.bukti ?? [s.baris!, s.baris!];

/** Menyeragamkan ketikan: huruf kecil, tanpa tanda baca, spasi tunggal. */
const rapi = (t: string): string => t.toLowerCase().replace(/[’']/g, "'").replace(/[^\p{L}\p{N}' ]/gu, ' ').replace(/\s+/g, ' ').trim();

/** Jarak sunting dua kata. */
function jarak(a: string, b: string): number {
  let lalu = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const kini = [i];
    for (let j = 1; j <= b.length; j++) kini[j] = Math.min(lalu[j]! + 1, kini[j - 1]! + 1, lalu[j - 1]! + (a[i - 1] === b[j - 1] ? 0 : 1));
    lalu = kini;
  }
  return lalu[b.length]!;
}

/** Ketikan isian: tepat, salah ketik satu huruf (kata 7 huruf ke atas), atau salah. */
export function periksaKetik(jawab: string, kata: string): 'tepat' | 'ejaan' | 'salah' {
  const a = rapi(jawab), w = rapi(kata);
  if (a === w) return 'tepat';
  return w.length >= 7 && jarak(a, w) === 1 ? 'ejaan' : 'salah';
}

export const bintang = (benar: number, total: number): number => {
  const r = total ? benar / total : 0;
  return r >= 0.99 ? 3 : r >= 0.65 ? 2 : r >= 0.3 ? 1 : 0;
};
export const xpNonton = (benar: number, pakaiSubtitle: boolean): number => 5 + benar * 5 + (pakaiSubtitle ? 0 : 10);

const KUNCI = 'cilukata.nonton.v1';
/** Bintang terbaik tiap episode, per bahasa: `{ "zh-1": 3 }`. */
export function bintangTersimpan(): Record<string, number> {
  try { return JSON.parse(defaultStorage().getItem(KUNCI) ?? '{}') as Record<string, number>; } catch { return {}; }
}
export function simpanBintang(id: string, n: number): void {
  const semua = bintangTersimpan();
  if ((semua[id] ?? -1) >= n) return;
  semua[id] = n;
  defaultStorage().setItem(KUNCI, JSON.stringify(semua));
}
