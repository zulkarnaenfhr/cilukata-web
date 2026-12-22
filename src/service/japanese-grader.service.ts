// Penilai ucapan bahasa Jepang. Pengenal suara ja-JP bisa menulis kanji, kana, atau (jarang) romaji, jadi ucapan
// dibandingkan dengan beberapa bentuk sasaran: tulisan, bacaan kana, dan cara tulis lain dari materi. Kana dan romaji
// disamakan lewat tabel konversi lalu dibandingkan per bunyi (mora). Kanji yang tidak ada di daftar sasaran tidak bisa
// dibaca, jadi dinilai belum cocok (keterbatasan yang dicatat di docs/06-jepang.md).
import { keRomaji } from '@base/helper/util/kana.util.mjs';
import { bacaanJepang, tulisanJepang } from '@base/helper/util/furigana.util';
import { isOriginalName, type LearnerName } from '@base/entity/learner-name.model';
import { BUKAN_NAMA_ROMAJI_JA, BUKAN_SUKA_JA, NAMA_JA, NEGARA_BUKAN_NAMA_JA, NEGARA_JA, UMUR_JA, UMUR_ROMAJI_JA } from './data-diri.service';
import { cukupDekat, selisih } from './kecocokan-jawaban.service';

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

/** "わたしは" boleh diucapkan atau tidak (bahasa Jepang biasa menghilangkannya). */
const SAYA = bunyi('わたしは');

/** Membuang "わたしは", kecuali bila kalimatnya hanya berisi itu. */
function tanpaSaya(b: readonly string[]): readonly string[] {
  const hasil: string[] = [];
  for (let i = 0; i < b.length; i++) {
    if (SAYA.every((x, j) => b[i + j] === x)) i += SAYA.length - 1;
    else hasil.push(b[i]!);
  }
  return hasil.length ? hasil : b;
}

/** Bunyi untuk perbandingan ketat: 私 dibaca わたし dan 才 sama dengan 歳, lalu sapaan pembuka (はい, じゃあ) dan partikel akhir diabaikan. */
function bunyiKetat(teks: string): { bunyi: readonly string[]; panjang: number; negasi: number; angka: string } {
  const bersih = teks.normalize('NFKC').replace(/[^\p{L}\p{N}ー]/gu, '').replace(/私/g, 'わたし')
    .replace(/\d+/g, (d) => (d.length <= 8 ? angkaKanji(Number(d)) : d)).replace(/(?<=[一二三四五六七八九十百])才/g, '歳');
  const inti = bersih.replace(/^(はい|じゃあ|ええ|hai|jaa)(?=.)/i, '').replace(/(?<=.)[ねよ]+$/, '');
  const b = bunyi(inti);
  // `panjang` dihitung dengan "わたしは", supaya kelonggaran salah dengar tidak menyusut karena dibuang.
  return { bunyi: tanpaSaya(b), panjang: b.length, negasi: bersih.match(/ない|ません|なかった|nai|masen/gi)?.length ?? 0, angka: inti.match(/[一二三四五六七八九十百千万]/g)?.join('') ?? '' };
}

/** Satu bentuk sasaran cocok: negasi dan angka sama, dan bunyinya hanya meleset sedikit (dua arah, berurutan). */
function dekatJepang(ucap: string, sasaran: string): boolean {
  const u = bunyiKetat(ucap);
  const s = bunyiKetat(sasaran);
  if (s.bunyi.length === 0 || u.negasi !== s.negasi || (u.angka !== '' && s.angka !== '' && u.angka !== s.angka)) return false;
  return cukupDekat(selisih(s.bunyi, u.bunyi, (a, b) => a === b), s.panjang, 12);
}

/** Klausa sapaan di kalimat sasaran yang boleh tidak ikut diucapkan. */
const SANTUN = /^(はじめまして|はい|ええ|じゃあ|こんにちは|おはよう(ございます)?|ありがとう(ございます)?)$/;

/** Kalimat sasaran utuh, dan tanpa klausa sapaannya bila masih ada isinya. */
function pilihanJepang(sasaran: string): string[] {
  const klausa = sasaran.split(/[、。！？，,.!?]+/).filter(Boolean);
  const isi = klausa.filter((k) => !SANTUN.test(k));
  return isi.length && isi.length < klausa.length ? [sasaran, `${isi.join('、')}。`] : [sasaran];
}

/** Ketikan romaji: huruf kecil, bunyi panjang bermakron dieja, tanda baca menjadi spasi. Kosong bila memuat huruf Jepang. */
function romajiKetik(ucap: string): string {
  const t = ucap.normalize('NFKC').toLowerCase().replace(/ō/g, 'ou').replace(/ū/g, 'uu').replace(/ā/g, 'aa').replace(/ē/g, 'ee').replace(/ī/g, 'ii');
  return /[^\P{L}a-z]/u.test(t) ? '' : t.replace(/[^a-z0-9']+/g, ' ').trim();
}

/** Kata romaji yang boleh dianggap nama: bukan kosakata Jepang, bukan kebangsaan, dan bukan bentuk kata kerja atau sangkalan. */
function namaRomaji(kata: string): boolean {
  const rapat = kata.replace(/ou|oo/g, 'o').replace(/uu/g, 'u').replace(/aa/g, 'a').replace(/ii/g, 'i').replace(/ee|ei/g, 'e');
  return !BUKAN_NAMA_ROMAJI_JA.has(rapat) && !/(jin|mas[eu]n?|mashita|nai|katta)$/.test(rapat);
}

/**
 * Data diri di kalimat sasaran (nama, umur, asal, kesukaan) yang boleh diisi milik pelajar: ucapan dikembalikan
 * dengan isian itu diganti isi contoh. Seluruh ucapan harus berbentuk kalimat slot itu dan isinya harus sesuai;
 * kalimat lain dikembalikan apa adanya.
 */
function isiSasaran(ucap: string, sasaran: string, nama: string): string {
  const rapi = (t: string): string => t.normalize('NFKC').replace(/[^\p{L}\p{N}ー・]/gu, '').replace(/私/g, 'わたし');
  const u = rapi(ucap);
  const s = rapi(sasaran);
  const r = romajiKetik(ucap);
  if (s.includes(`わたしは${nama}です`)) {
    const latin = /^(hajimemashite )?(?:watashi ?(?:wa|ha) )?([a-z']{2,}(?: [a-z']{2,})?) desu$/.exec(r);
    if (latin && latin[2]!.split(' ').every(namaRomaji)) return `${latin[1] ? 'はじめまして' : ''}わたしは${nama}です`;
    const m = new RegExp(`^(はじめまして)?(?:わたしは)?(${NAMA_JA})です$`, 'u').exec(u);
    return m && !NEGARA_BUKAN_NAMA_JA.test(m[2]!) ? `${m[1] ?? ''}わたしは${nama}です` : u;
  }
  const umur = new RegExp(`^(?:わたしは)?(${UMUR_JA})(?:歳|さい)です$`, 'u').exec(s);
  if (umur) {
    const cocok = new RegExp(`^(?:わたしは)?${UMUR_JA}(?:歳|才|さい)です$`, 'u').test(u)
      || new RegExp(`^(?:watashi(?:wa|ha))?${UMUR_ROMAJI_JA}saidesu$`).test(r.replace(/ /g, ''));
    return cocok ? `${umur[1]!}歳です` : u;
  }
  const asal = new RegExp(`^わたしは(${NEGARA_JA})(?:人|じん)です$`, 'u').exec(s);
  if (asal) return new RegExp(`^(?:わたしは)?${NEGARA_JA}(?:人|じん)です$`, 'u').test(u) ? `わたしは${asal[1]!}人です` : u;
  const suka = /^(?:わたしは)?(.+?)が(?:好|す)きです$/u.exec(s);
  if (suka) {
    const m = /^(?:わたしは)?(.{1,12})が(?:好|す)きです$/u.exec(u);
    return m && !BUKAN_SUKA_JA.test(m[1]!) ? `${suka[1]!}が好きです` : u;
  }
  return u;
}

/**
 * Jawaban Video Call (ucapan, atau ketikan dalam kanji, kana, atau romaji) cocok dengan kalimat sasaran dalam salah
 * satu bentuknya. Bila `pelajar` diberikan, data diri pelajar boleh diisi miliknya sendiri.
 */
export function cocokJepang(ucap: string, hz: string, pelajar?: LearnerName): boolean {
  const nama = pelajar && (isOriginalName(pelajar) ? 'アンディ' : pelajar.id);
  return sasaranJepang(hz).flatMap(pilihanJepang).some((s) => dekatJepang(ucap, s) || (nama !== undefined && dekatJepang(isiSasaran(ucap, s, nama), s)));
}
