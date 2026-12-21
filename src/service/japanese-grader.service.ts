// Penilai ucapan bahasa Jepang. Pengenal suara ja-JP bisa menulis kanji, kana, atau (jarang) romaji, jadi ucapan
// dibandingkan dengan beberapa bentuk sasaran: tulisan, bacaan kana, dan cara tulis lain dari materi. Kana dan romaji
// disamakan lewat tabel konversi lalu dibandingkan per bunyi (mora). Kanji yang tidak ada di daftar sasaran tidak bisa
// dibaca, jadi dinilai belum cocok (keterbatasan yang dicatat di docs/06-jepang.md).
import { keRomaji } from '@base/helper/util/kana.util.mjs';
import { bacaanJepang, tulisanJepang } from '@base/helper/util/furigana.util';

/** Bagian bunyi sasaran yang harus terdengar. */
const AMBANG = 0.7;
const ANGKA = ['', '一', '二', '三', '四', '五', '六', '七', '八', '九'];

/** Angka 0 sampai 99.999.999 ditulis dengan kanji (pengenal suara sering menulis digit). */
export function angkaKanji(n: number): string {
  if (n === 0) return 'ゼロ';
  if (n >= 10_000) return angkaKanji(Math.floor(n / 10_000)) + '万' + (n % 10_000 ? angkaKanji(n % 10_000) : '');
  let hasil = '';
  for (const [nilai, huruf] of [[1000, '千'], [100, '百'], [10, '十']] as const) {
    const k = Math.floor(n / nilai) % 10;
    if (k) hasil += (k > 1 ? ANGKA[k] : '') + huruf;
  }
  return hasil + ANGKA[n % 10];
}

/** Daftar bunyi: romaji per mora (kanji satu bunyi per huruf), bunyi panjang dan partikel disamakan. */
function bunyi(teks: string): string[] {
  const t = teks.normalize('NFKC').toLowerCase().replace(/\d+/g, (d) => (d.length <= 8 ? angkaKanji(Number(d)) : d));
  const romaji = keRomaji(t).replace(/[^\p{L}\p{N}]/gu, '')
    .replace(/ou|oo/g, 'o').replace(/uu/g, 'u').replace(/aa/g, 'a').replace(/ii/g, 'i').replace(/ee|ei/g, 'e')
    .replace(/wa/g, 'ha').replace(/wo/g, 'o');
  return romaji.match(/n(?![aeiouy])|[bcdfghjkmnpqrstvwxyz]*[aeiou]|./gu) ?? [];
}

/** Panjang urutan bunyi bersama terpanjang. */
function sama(a: readonly string[], b: readonly string[]): number {
  let baris = new Array<number>(b.length + 1).fill(0);
  for (const x of a) {
    const baru = [0];
    b.forEach((y, j) => baru.push(x === y ? baris[j]! + 1 : Math.max(baru[j]!, baris[j + 1]!)));
    baris = baru;
  }
  return baris[b.length]!;
}

/** 0 sampai 1: seberapa lengkap bunyi sasaran terdengar; ucapan yang jauh lebih panjang dianggap bukan sasaran. */
function skor(didengar: string, sasaran: string): number {
  const d = bunyi(didengar);
  const s = bunyi(sasaran);
  if (s.length === 0 || d.length > s.length * 1.6 + 1) return 0;
  // Kata dua bunyi harus persis; tiga bunyi boleh meleset satu.
  const n = sama(d, s) / s.length;
  return s.length === 2 && n < 1 ? 0 : n;
}

/** Menilai semua transkripsi terhadap semua bentuk sasaran. `terbaik` = transkripsi paling mirip (untuk ditampilkan). */
export function nilaiJepang(didengar: readonly string[], sasaran: readonly string[]): { lulus: boolean; terbaik: string } {
  let terbaik = '';
  let nilai = -1;
  for (const d of didengar) {
    const n = Math.max(0, ...sasaran.map((s) => skor(d, s)));
    if (n > nilai) { terbaik = d; nilai = n; }
  }
  return { lulus: nilai >= (sasaran.some((s) => bunyi(s).length === 3) ? 0.66 : AMBANG), terbaik };
}

/** Bentuk sasaran satu kalimat berfurigana: tulisan (kanji) dan bacaan kana. Keduanya diterima. */
export function sasaranJepang(hz: string): string[] {
  return [...new Set([tulisanJepang(hz), bacaanJepang(hz)])];
}

/**
 * Kemiripan dua arah (0 sampai 1, seperti F1 atas bunyi): bunyi yang sama dihitung dua kali, jadi jawaban yang
 * jauh lebih panjang atau yang berbeda di bagian isinya (mis. jam lain) tidak lolos, sementara kata tambahan kecil masih boleh.
 */
function kemiripan(didengar: string, sasaran: string): number {
  const d = bunyi(didengar);
  const s = bunyi(sasaran);
  if (d.length + s.length === 0) return 0;
  return (2 * sama(d, s)) / (d.length + s.length);
}

/** Batas kemiripan dua arah untuk Video Call (lebih ketat dari penilai ucapan biasa). */
const AMBANG_KEMIRIPAN = 0.8;

/**
 * Jawaban Video Call (ucapan, atau ketikan dalam kanji, kana, atau romaji) cocok dengan kalimat sasaran:
 * penilai ucapan Jepang harus lulus, dan kemiripan dua arah dengan salah satu bentuk sasaran cukup.
 */
export function cocokJepang(ucap: string, hz: string): boolean {
  const sasaran = sasaranJepang(hz);
  return nilaiJepang([ucap], sasaran).lulus && sasaran.some((s) => kemiripan(ucap, s) >= AMBANG_KEMIRIPAN);
}
