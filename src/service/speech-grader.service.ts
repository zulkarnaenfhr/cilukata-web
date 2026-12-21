// Penilai ucapan: membandingkan BUNYI (pinyin tanpa nada), bukan aksara persis. Padanan `SpeechGrader.swift` di iOS.
//
// Pengenal suara sering menulis homofon (在/再, 他/她), angka ("1" untuk 一), atau aksara lain yang bunyinya sama.
// Untuk pemula, nada dan beberapa bunyi mirip (zh/z, ch/c, sh/s, -ng/-n, ü/u) diberi toleransi.
// Kursus Inggris dinilai per kata (singkatan diurai, angka dieja).
import type { PinyinTable } from '@base/entity/pinyin-table.model';

/** Ambang lulus (bagian suku kata target yang terdengar). */
export const AMBANG_LULUS = 0.6;
/** Ambang untuk kalimat pendek (3 suku kata atau kurang): satu suku kata meleset masih boleh. */
export const AMBANG_PENDEK = 0.5;
/** Nilai untuk suku kata yang cocok hanya setelah disamakan (bunyi mirip). */
const NILAI_MIRIP = 0.85;

/** Angka ke Hanzi (pengenal suara sering menulis "1" untuk 一). */
const ANGKA_HANZI: Readonly<Record<string, string>> = {
  '0': '零', '1': '一', '2': '二', '3': '三', '4': '四', '5': '五', '6': '六', '7': '七', '8': '八', '9': '九',
};

/** Singkatan bahasa Inggris dan bentuk panjangnya, dengan urutan yang sama dengan Swift. */
const SINGKATAN: readonly (readonly [string, string])[] = [
  ["won't", 'will not'], ["can't", 'can not'], ['cannot', 'can not'], ["shan't", 'shall not'],
  ["n't", ' not'], ["'m", ' am'], ["'re", ' are'], ["'ll", ' will'], ["'ve", ' have'], ["'d", ' would'],
  ["let's", 'let us'], ["'s", ' is'], ['gonna', 'going to'], ['wanna', 'want to'], ['ok', 'okay'],
];

const SATUAN = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve',
  'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'];
const PULUHAN = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];

/** True bila titik kode berada di rentang aksara Han yang dipakai untuk bunyi (sama dengan Swift: 3400...9FFF). */
function aksaraHan(kode: number): boolean {
  return kode >= 0x3400 && kode <= 0x9fff;
}

/** True bila teks punya Hanzi umum (4E00...9FFF atau 3400...4DBF): menentukan teks itu Mandarin atau Inggris. */
export function punyaHanzi(teks: string): boolean {
  for (const ch of teks) {
    const k = ch.codePointAt(0)!;
    if ((k >= 0x4e00 && k <= 0x9fff) || (k >= 0x3400 && k <= 0x4dbf)) return true;
  }
  return false;
}

/** Angka 0 sampai 999.999 dieja menjadi daftar kata Inggris ("21" menjadi twenty, one). */
export function ejaAngka(n: number): string[] {
  if (n < 20) return [SATUAN[n]!];
  if (n < 100) return [PULUHAN[Math.floor(n / 10)]!, ...(n % 10 ? [SATUAN[n % 10]!] : [])];
  if (n < 1000) return [SATUAN[Math.floor(n / 100)]!, 'hundred', ...(n % 100 ? ejaAngka(n % 100) : [])];
  return [...ejaAngka(Math.floor(n / 1000)), 'thousand', ...(n % 1000 ? ejaAngka(n % 1000) : [])];
}

/** Kata-kata Inggris (huruf kecil) untuk dibandingkan; "I'm" menjadi "i am", "21" menjadi "twenty one". */
export function kataInggris(teks: string): string[] {
  let s = teks.toLowerCase().replace(/\u2019/g, "'");
  s = s.replace(/(\d),(\d)/g, (_, a: string, b: string) => a + b);
  for (const [a, b] of SINGKATAN) {
    if (a.startsWith("'") || a.startsWith("n'")) s = s.split(a).join(b);
    else s = s.replace(new RegExp(`\\b${a}\\b`, 'g'), () => b);
  }
  const keluar: string[] = [];
  for (const w of s.split(/[^\p{L}\p{N}]+/u).filter(Boolean)) {
    if (/^\d+$/.test(w) && Number(w) < 1_000_000) keluar.push(...ejaAngka(Number(w)));
    else keluar.push(w);
  }
  return keluar;
}

/** Bentuk longgar kata Inggris: akhiran -s, -es, -ed, -d diabaikan (walk = walks = walked). */
export function longgarInggris(kata: string): string {
  if ([...kata].length <= 3) return kata;
  for (const suf of ['ies', 'es', 'ed', 's', 'd']) {
    if (kata.endsWith(suf) && kata.length - suf.length >= 3) return kata.slice(0, kata.length - suf.length);
  }
  return kata;
}

/** Menyamakan bunyi pinyin yang mirip (zh dan z, -ng dan -n, ü dan u) supaya penilaian tidak terlalu ketat. */
export function longgarPinyin(suku: string): string {
  let s = suku;
  for (const [a, b] of [['zh', 'z'], ['ch', 'c'], ['sh', 's']] as const) {
    if (s.startsWith(a)) s = b + s.slice(a.length);
  }
  if (s.endsWith('ng')) s = s.slice(0, -1);
  return s.replace(/ü/g, 'u').replace(/v/g, 'u');
}

/** Penilai ucapan berdasarkan tabel pinyin. */
export class SpeechGrader {
  constructor(private readonly tabel: PinyinTable) {}

  /**
   * Daftar suku kata sebuah teks. Teks Hanzi: pinyin tanpa nada tiap aksara (angka diubah ke Hanzi dulu,
   * huruf Latin diabaikan, aksara yang tak ada di tabel dipakai apa adanya). Teks tanpa Hanzi: daftar kata Inggris.
   */
  syllables(teks: string): string[] {
    let adaHan = false;
    for (const ch of teks) if (aksaraHan(ch.codePointAt(0)!)) { adaHan = true; break; }
    if (!adaHan && /[\p{L}\p{N}]/u.test(teks)) return kataInggris(teks);
    const keluar: string[] = [];
    for (const ch of teks) {
      const hz = ANGKA_HANZI[ch] ?? ch;
      if (!aksaraHan(hz.codePointAt(0)!)) continue;
      keluar.push(this.tabel.polos(hz) ?? hz);
    }
    return keluar;
  }

  /** Pinyin ber-nada sebuah teks; aksara di luar tabel (termasuk huruf Latin) dipakai apa adanya. */
  pinyin(teks: string): string {
    return this.tabel.teks(teks);
  }

  /**
   * Kalimat untuk obrolan bebas: transkripsi utuh; alternatif dipakai hanya bila panjangnya hampir sama dan
   * jauh lebih cocok dengan salah satu target (sama dengan `SpeechGrader.pick` di iOS).
   */
  pick(transkrip: string, alternatif: readonly string[], targets: readonly string[]): string {
    const panjang = this.syllables(transkrip).length;
    const dekat = (t: string): boolean => Math.abs(this.syllables(t).length - panjang) <= 1;
    const b = this.best(alternatif.filter(dekat), targets);
    if (b === undefined) return transkrip;
    const kena = targets.find((t) => this.score(b, t) >= 0.85 && dekat(t));
    return kena !== undefined && this.score(b, kena) > this.score(transkrip, kena) ? b : transkrip;
  }

  /** 0 sampai 1: bagian suku kata target yang muncul di ucapan (urutan tidak wajib). */
  score(said: string, expected: string): number {
    const e = this.syllables(expected);
    const s = this.syllables(said);
    if (e.length === 0) return s.length === 0 ? 0 : 1;
    const dipakai = new Array<boolean>(s.length).fill(false);
    let total = 0;
    const longgar = punyaHanzi(expected) ? longgarPinyin : longgarInggris;
    for (const syl of e) {
      let i = s.findIndex((x, j) => !dipakai[j] && x === syl);
      if (i >= 0) {
        dipakai[i] = true;
        total += 1;
      } else {
        const l = longgar(syl);
        i = s.findIndex((x, j) => !dipakai[j] && longgar(x) === l);
        if (i >= 0) {
          dipakai[i] = true;
          total += NILAI_MIRIP;
        }
      }
    }
    return total / e.length;
  }

  /** Skor terbaik dari beberapa kemungkinan transkripsi (0 bila daftar kosong). */
  scoreBest(heard: readonly string[], expected: string): number {
    return heard.reduce((m, h) => Math.max(m, this.score(h, expected)), 0);
  }

  /** Lulus bila skor mencapai ambang; kalimat pendek (3 suku kata atau kurang) punya ambang lebih rendah. */
  passes(skor: number, expected: string): boolean {
    return skor >= (this.syllables(expected).length <= 3 ? AMBANG_PENDEK : AMBANG_LULUS);
  }

  /** Penilai yang cocok dengan `SpeechJudge`: benar bila transkripsi terbaik cukup mirip dengan target. */
  judge = (heard: readonly string[], target: string): boolean => this.passes(this.scoreBest(heard, target), target);

  /** Transkripsi yang paling cocok dengan salah satu target (untuk ditampilkan). Bila seri, yang pertama. */
  best(heard: readonly string[], targets: readonly string[]): string | undefined {
    if (targets.length === 0) return heard[0];
    const nilai = (h: string): number => targets.reduce((m, t) => Math.max(m, this.score(h, t)), 0);
    let hasil: string | undefined;
    for (const h of heard) if (hasil === undefined || nilai(hasil) < nilai(h)) hasil = h;
    return hasil;
  }
}
