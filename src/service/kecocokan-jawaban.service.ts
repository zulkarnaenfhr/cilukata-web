// Penilaian jawaban Video Call: ucapan dan kalimat sasaran dibandingkan dua arah dan berurutan. Negasi dan angka
// harus sama, kata isi tidak boleh ditukar; homofon, tanda baca, partikel, dan angka berupa digit tetap diterima.
// Penilai latihan (`SpeechGrader.score`) sengaja tidak diubah: ia tetap sama dengan versi iOS.
import type { LearnerName } from '@base/entity/learner-name.model';
import { BUKAN_HOBI_EN, BUKAN_HOBI_ZH, BUKAN_NAMA_EN, BUKAN_NAMA_ZH, KEBANGSAAN_EN, TEMPAT_EN, TEMPAT_ZH } from './data-diri.service';
import { kataInggris, longgarInggris, longgarPinyin, punyaHanzi, type SpeechGrader } from './speech-grader.service';

/** Banyaknya bunyi/kata yang ditukar, tidak terucap, dan ditambahkan. */
export interface Selisih { ganti: number; hilang: number; lebih: number }

/** Selisih paling sedikit (jarak sunting) antara sasaran dan ucapan; urutan diperhitungkan. */
export function selisih(harap: readonly string[], ucap: readonly string[], sama: (a: string, b: string) => boolean): Selisih {
  type Sel = Selisih & { biaya: number };
  const tambah = (s: Sel, k: keyof Selisih): Sel => ({ ...s, [k]: s[k] + 1, biaya: s.biaya + 1 });
  let baris: Sel[] = [{ ganti: 0, hilang: 0, lebih: 0, biaya: 0 }];
  for (let j = 1; j <= ucap.length; j++) baris.push(tambah(baris[j - 1]!, 'lebih'));
  for (const h of harap) {
    const baru: Sel[] = [tambah(baris[0]!, 'hilang')];
    ucap.forEach((u, j) => {
      let pilih = sama(h, u) ? baris[j]! : tambah(baris[j]!, 'ganti');
      for (const lain of [tambah(baris[j + 1]!, 'hilang'), tambah(baru[j]!, 'lebih')]) if (lain.biaya < pilih.biaya) pilih = lain;
      baru.push(pilih);
    });
    baris = baru;
  }
  return baris[ucap.length]!;
}

/**
 * Selisih yang masih dianggap salah dengar. `perGanti`: satu bunyi boleh tertukar tiap sekian bunyi, jadi kalimat
 * pendek tidak boleh ada yang tertukar. Bunyi hilang dan tambahan sebanding dengan panjang kalimat.
 */
export function cukupDekat(s: Selisih, panjang: number, perGanti: number): boolean {
  return s.ganti <= Math.floor(panjang / perGanti) && s.hilang <= Math.floor(panjang / 5) && s.lebih <= Math.floor(panjang / 4);
}

// --- Mandarin ---

const ANGKA_ZH: Readonly<Record<string, number>> = {
  零: 0, 〇: 0, 一: 1, 幺: 1, 二: 2, 两: 2, 三: 3, 四: 4, 五: 5, 六: 6, 七: 7, 八: 8, 九: 9,
};
const SATUAN_ZH: Readonly<Record<string, number>> = { 十: 10, 百: 100, 千: 1000, 万: 10_000, 亿: 100_000_000 };

/** Partikel, erhua, dan kata kecil yang boleh ada atau tidak. */
const RINGAN_ZH = new Set('啊呀吧呢吗嘛啦哦噢嗯呃哎哟唉喔呗了的得儿个很也都就');
/** Kata sopan yang boleh ditambahkan pelajar. */
const SOPAN_ZH = ['谢', '请'];
const NEGASI_ZH = new Set(['不', '没', '别', '別', '未']);

/** Deretan angka Hanzi menjadi digit: 二十 = 20, 三百八 = 380, 一三九 = 139. */
function digitHanzi(deret: string): string {
  const c = [...deret];
  if (!c.some((x) => x in SATUAN_ZH)) return c.map((x) => ANGKA_ZH[x]).join('');
  let hasil = '';
  let total = 0;
  let bagian = 0;
  let angka: number | null = null;
  let satuan = 0;
  c.forEach((x, i) => {
    const s = SATUAN_ZH[x];
    if (s === undefined) {
      // Dua angka berurutan sesudah satuan ("十一一") berarti bilangan baru.
      if (angka) {
        hasil += String(total + bagian + angka);
        total = bagian = satuan = 0;
      }
      angka = ANGKA_ZH[x]!;
      return;
    }
    if (s >= 10_000) {
      total += (bagian + (angka ?? 0) || 1) * s;
      bagian = 0;
    } else bagian += (angka ?? 1) * s;
    angka = null;
    satuan = s;
    // "三百八" berarti 380.
    const akhir = c[i + 1];
    if (i + 2 === c.length && s >= 100 && akhir !== undefined && akhir in ANGKA_ZH && ANGKA_ZH[akhir]) c[i + 1] = `${akhir}*`;
  });
  const ekor = c.at(-1)!.endsWith('*') ? (ANGKA_ZH[c.at(-1)![0]!]! * satuan) / 10 : (angka ?? 0);
  return hasil + String(total + bagian + ekor);
}

/** Aksara, kata Latin, dan digit (berawalan #) dari kalimat Mandarin, masih dengan partikelnya. */
function uraiZh(teks: string): string[] {
  const s = teks.normalize('NFKC').toLowerCase()
    // "一" di 一共, 一起, dan sejenisnya dibuang dulu supaya tidak menempel ke angka di depannya.
    .replace(/一(?=[共起直定般样])/g, '')
    .replace(/(\d{1,2}):30/g, '$1点半').replace(/(\d{1,2}):00/g, '$1点').replace(/(\d{1,2}):(\d\d)/g, '$1点$2')
    .replace(/(\d+)\.(\d)度/g, '$1度$2').replace(/(\d),(\d)/g, '$1$2')
    .replace(/[^\p{L}\p{N}]/gu, '');
  // Nama kota yang memuat aksara angka (万隆, 三宝垄) bukan bilangan.
  const potong = s.match(/万隆|三宝垄|\d+|[零〇一幺二两三四五六七八九十百千万亿]+|[a-z]+|./gu) ?? [];
  return potong.flatMap((p) => {
    if (p === '万隆' || p === '三宝垄') return [...p];
    // "一" sendirian (一起, 一点, 一个) bukan angka yang dibandingkan.
    if (p === '1' || p === '一') return [];
    if (/^\d+$/.test(p)) return [...p].map((d) => `#${d}`);
    if ([...p].every((x) => x in ANGKA_ZH || x in SATUAN_ZH)) return [...digitHanzi(p)].map((d) => `#${d}`);
    return [p];
  });
}

// --- Inggris ---

const RINGAN_EN = new Set(['a', 'an', 'the', 'um', 'uh', 'er', 'erm', 'please', 'well', 'just', 'really', 'very']);
const NEGASI_EN = new Set(['not', 'no', 'never', 'nothing', 'nobody', 'none', 'neither']);
/** Kata berbunyi sama yang sering tertukar oleh pengenal suara. */
const HOMOFON_EN: Readonly<Record<string, string>> = {
  too: 'to', there: 'their', hear: 'here', buy: 'by', bye: 'by', won: 'one', write: 'right', mister: 'mr', miss: 'ms',
};
const DASAR = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve',
  'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'];
const PULUH = ['twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];
const BESAR: Readonly<Record<string, number>> = { hundred: 100, thousand: 1000, million: 1_000_000 };
const URUTAN = ['', 'first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth', 'ninth', 'tenth', 'eleventh',
  'twelfth', 'thirteenth', 'fourteenth', 'fifteenth', 'sixteenth', 'seventeenth', 'eighteenth', 'nineteenth', 'twentieth',
  'twenty first', 'twenty second', 'twenty third', 'twenty fourth', 'twenty fifth', 'twenty sixth', 'twenty seventh',
  'twenty eighth', 'twenty ninth', 'thirtieth', 'thirty first'];

/** Nilai kata bilangan di bawah seratus, atau -1. */
function nilaiKata(k: string): number {
  const d = DASAR.indexOf(k);
  if (d >= 0) return d;
  const p = PULUH.indexOf(k);
  return p >= 0 ? (p + 2) * 10 : -1;
}

/** Kata bilangan atau digit ("q0812q") menjadi digit berawalan #; kata lain tetap. */
function satukanAngka(kata: readonly string[]): string[] {
  const bilangan = (k: string | undefined): boolean => k !== undefined && (nilaiKata(k) >= 0 || k in BESAR || /^q\d+q$/.test(k));
  const hasil: string[] = [];
  let total = 0;
  let bagian: number | null = null;
  const tuang = (digit: string): void => { hasil.push(...[...digit].map((d) => `#${d}`)); };
  const tutup = (): void => {
    if (bagian !== null) tuang(String(total + bagian));
    else if (total) tuang(String(total));
    total = 0;
    bagian = null;
  };
  kata.forEach((k, i) => {
    const sebelum = kata[i - 1];
    const sesudah = kata[i + 1];
    let n = nilaiKata(k);
    // "oh" berarti nol, dan "one" berarti angka, hanya bila berdampingan dengan bilangan lain.
    if ((k === 'oh' || k === 'o') && (bilangan(sebelum) || bilangan(sesudah))) n = 0;
    if (k === 'one' && !bilangan(sebelum) && !bilangan(sesudah)) n = -1;
    if (/^q\d+q$/.test(k)) {
      const digit = k.slice(1, -1);
      // "1 million": digit tunggal ini pengali.
      if (sesudah !== undefined && sesudah in BESAR) { tutup(); bagian = Number(digit); }
      else if (digit === '1' && !bilangan(sebelum) && !bilangan(sesudah)) { tutup(); hasil.push('one'); }
      else { tutup(); tuang(digit); }
      return;
    }
    if (k in BESAR) {
      const b = BESAR[k]!;
      if (b === 100) bagian = (bagian || 1) * b;
      else {
        total += (bagian || 1) * b;
        bagian = null;
      }
      return;
    }
    if (n >= 0) {
      const gabung = bagian !== null && ((bagian >= 100 && bagian % 100 === 0) || (bagian % 10 === 0 && bagian % 100 >= 20 && n > 0 && n < 10));
      if (gabung) bagian! += n;
      else if (bagian === null && total) bagian = n;
      else {
        tutup();
        // Nol di depan (nomor telepon, kamar) tetap ditulis.
        if (n === 0) tuang('0');
        else bagian = n;
      }
      return;
    }
    if (k === 'and' && (total || (bagian ?? 0) >= 100) && bilangan(sesudah)) return;
    tutup();
    hasil.push(k);
  });
  tutup();
  return hasil;
}

/** Huruf yang dieja satu-satu ("P-R-A-T-A-M-A") disatukan menjadi kata. */
function satukanEjaan(kata: readonly string[]): string[] {
  const hasil: string[] = [];
  let eja: string[] = [];
  const tutup = (): void => {
    hasil.push(...(eja.length >= 3 ? [eja.join('')] : eja));
    eja = [];
  };
  for (const k of kata) {
    if (/^[a-z]$/.test(k)) eja.push(k);
    else { tutup(); hasil.push(k); }
  }
  tutup();
  return hasil;
}

/**
 * Singkatan yang diketik tanpa apostrof ("im", "lets", "dont"). "ill", "well", "were", "id", "shell", dan "wed"
 * tidak ikut karena juga kata biasa.
 */
const TANPA_APOSTROF = /\b(?:(i)(m|ve)|(let|he|she|that|what|where|how|who|there|here)(s)|(you|they)(re|ve)|(we)(ve)|(do|does|did|is|are|was|were|could|would|should|has|have|ca|wo)(nt))\b/g;

/** Kata-kata kalimat Inggris, masih dengan kata kecilnya. */
function uraiEn(teks: string): string[] {
  let s = teks.toLowerCase().replace(/(\d),(?=\d{3})/g, '$1')
    .replace(TANPA_APOSTROF, (_semua, ...g: (string | undefined)[]) => {
      const [depan, akhir] = g.slice(0, 10).filter((x): x is string => typeof x === 'string');
      // "cant" = ca + n't, "dont" = do + n't.
      return akhir === 'nt' ? `${depan}n't` : `${depan}'${akhir}`;
    });
  s = s.replace(/\bit['’]?s\b/g, 'it is');
  if (s.includes('@')) s = s.replace(/@/g, ' at ').replace(/(\p{L})\.(?=\p{L})/gu, '$1 dot ');
  s = s.replace(/([$£])\s?(\d+)(\s(?:million|thousand))?/g, (_, m: string, n: string, b?: string) => `${n}${b ?? ''} ${m === '$' ? 'dollars' : 'pounds'}`)
    .replace(/(\d)%/g, '$1 percent')
    .replace(/(\d+)(?:st|nd|rd|th)\b/g, (semua, n: string) => URUTAN[Number(n)] || semua)
    .replace(/(\d+)\.(\d)/g, '$1 point $2')
    .replace(/\d+/g, ' q$& q ').replace(/ q(\d+) q /g, ' q$1q ');
  return satukanAngka(satukanEjaan(kataInggris(s))).map((k) => HOMOFON_EN[k] ?? k);
}

// --- Perbandingan ---

/** Cara membandingkan satu bahasa. */
interface Aturan {
  urai(teks: string): string[];
  ringan: ReadonlySet<string>;
  negasi: ReadonlySet<string>;
  /** Membuang kata sopan yang ditambahkan pelajar. */
  tanpaSopan(ucap: string[], harap: readonly string[]): string[];
  sama(a: string, b: string): boolean;
  perGanti: number;
  /** Paling banyak bunyi/kata yang bisa mengisi satu data diri. */
  maksIsi: number;
  /** Bunyi satu aksara atau kata. */
  bunyi(t: string): string;
}

function aturanZh(penilai: SpeechGrader): Aturan {
  const bunyi = (t: string): string => (t.startsWith('#') ? t : longgarPinyin(penilai.syllables(t)[0] ?? t));
  return {
    urai: uraiZh,
    ringan: RINGAN_ZH,
    negasi: NEGASI_ZH,
    // "谢谢你" dibuang utuh.
    tanpaSopan: (ucap, harap) => ucap.filter((t, i) => (!SOPAN_ZH.includes(t) || harap.includes(t))
      && !(t === '你' && ucap[i - 1] === '谢' && !harap.includes('谢'))),
    sama: (a, b) => a === b || bunyi(a) === bunyi(b),
    perGanti: 12,
    maksIsi: 8,
    bunyi,
  };
}

const bentukEn = (k: string): string => longgarInggris(k).replace(/e$/, '').replace(/y$/, 'i');

const ATURAN_EN: Aturan = {
  urai: uraiEn,
  ringan: RINGAN_EN,
  negasi: NEGASI_EN,
  tanpaSopan: (ucap, harap) => {
    const sopan = (k: string): boolean => (k === 'thanks' || k === 'thank' || k === 'yes') && !harap.includes(k);
    return ucap.filter((k, i) => !sopan(k) && !(k === 'you' && ucap[i - 1] === 'thank' && sopan('thank')));
  },
  sama: (a, b) => a === b || (!a.startsWith('#') && bentukEn(a) === bentukEn(b)),
  perGanti: 8,
  maksIsi: 6,
  bunyi: bentukEn,
};

/** Membuang kata kecil, kecuali bila kalimatnya hanya berisi itu. */
function saring(kata: string[], ringan: ReadonlySet<string>): string[] {
  const isi = kata.filter((k) => !ringan.has(k));
  return isi.length ? isi : kata;
}

/** Perbandingan ketat dua daftar kata: negasi dan angka harus sama, selebihnya boleh meleset sedikit. */
function dekat(a: Aturan, harap: readonly string[], ucap: readonly string[]): boolean {
  const negasi = (k: readonly string[]): number => k.filter((x) => a.negasi.has(x)).length;
  const angka = (k: readonly string[]): string => k.filter((x) => x.startsWith('#')).join('');
  return negasi(harap) === negasi(ucap) && angka(harap) === angka(ucap)
    && cukupDekat(selisih(harap, ucap, a.sama), harap.length, a.perGanti);
}

/** Klausa sopan santun: boleh tidak ikut diucapkan. */
const SANTUN = /^(谢谢[你您]?|多谢|好的|thank you( (very|so) much)?|thanks( a lot)?)$/i;

/**
 * Bagian kalimat sasaran yang boleh dijawab sendiri: seluruhnya, deretan anak kalimat yang cukup panjang, atau
 * kalimat tanpa klausa sopan santunnya.
 */
function pilihanSasaran(penilai: SpeechGrader, harap: string): string[] {
  const potong = harap.split(/([，。！？；：,.!?;:…]+)/);
  const anak: { teks: string; tanda: string; panjang: number; tanya: boolean }[] = [];
  for (let i = 0; i < potong.length; i += 2) {
    const teks = potong[i]!;
    const tanda = potong[i + 1] ?? '';
    if (teks.trim()) anak.push({ teks, tanda, panjang: penilai.syllables(teks).length, tanya: /[?？]/.test(tanda) });
  }
  const berdiri = (x: (typeof anak)[number]): boolean => !x.tanya && x.panjang >= 3;
  const adaPernyataan = anak.some(berdiri);
  const rangkai = (deret: typeof anak): string => deret.map((x) => x.teks + x.tanda).join('');
  const hasil = [harap];
  const isi = anak.filter((x) => !SANTUN.test(x.teks.trim()));
  // Klausa isinya harus ada yang bukan pertanyaan balik.
  if (isi.length < anak.length && isi.some((x) => !x.tanya)) hasil.push(rangkai(isi));
  for (let i = 0; i < anak.length; i++) {
    for (let j = i + 1; j <= anak.length; j++) {
      const deret = anak.slice(i, j);
      // Menjawab dengan pertanyaan baliknya saja ("您忙吗") belum menjawab.
      if (deret.reduce((n, x) => n + x.panjang, 0) < 3 || (adaPernyataan && !deret.some(berdiri))) continue;
      hasil.push(rangkai(deret));
    }
  }
  return hasil;
}

// --- Data diri pelajar ---

/** Macam data diri yang boleh ada di satu slot. */
type Slot = (nilai: readonly string[]) => boolean;

/** Satu bagian kalimat sasaran yang boleh diisi bebas. */
interface Isian {
  /** Kata-kata tepat sebelum isian (boleh kosong bila ada `jangkar`). */
  depan: readonly string[];
  /** Kata tepat sesudah isian, mis. 岁 atau 人. */
  jangkar?: string;
  /** Isi contoh dari naskah. */
  nilai: readonly string[];
  /** Isi yang sesuai dengan slotnya; isi contoh dan isi pelajar harus sama-sama lolos. */
  sah: Slot;
}

const angkaSaja: Slot = (n) => n.every((x) => x.startsWith('#'));

/** Slot nama dan tempat Mandarin diperiksa juga dari bunyinya, karena ketikan pinyin memakai aksara lain. */
function slotZh(bunyi: (t: string) => string): { namaZh: Slot; tempatZh: Slot } {
  const lafal = (n: readonly string[]): string => n.map(bunyi).join(' ');
  const tempat = new Set([...TEMPAT_ZH].map((t) => lafal([...t])));
  return {
    // Pertanyaan yang diketik pinyin: "shenme mingzi" (kata Latin) atau 身么名子 ("sen me", "min zi" bunyi longgar).
    namaZh: (n) => n.length <= 6 && !n.some((x) => x.startsWith('#') || BUKAN_NAMA_ZH.test(x))
      && !/shen ?me|ming ?zi|shei|sen me|min zi/.test(`${n.join(' ')}|${lafal(n)}`),
    tempatZh: (n) => tempat.has(lafal(n)),
  };
}
const hobiZh: Slot = (n) => !n.some((x) => BUKAN_HOBI_ZH.test(x));

const namaEn: Slot = (n) => n.length <= 3
  && !n.some((x) => x.startsWith('#') || BUKAN_NAMA_EN.has(x) || KEBANGSAAN_EN.has(x) || (x.length > 4 && x.endsWith('ing')));
const tempatEn: Slot = (n) => TEMPAT_EN.has(n.join(' '));
const bangsaEn: Slot = (n) => n.length === 1 && KEBANGSAAN_EN.has(n[0]!);
const hobiEn: Slot = (n) => !['it', 'that', 'to', 'you'].includes(n[0]!) && !n.some((x) => BUKAN_HOBI_EN.has(x));

/** Letak `cari` di dalam `kata`, mulai dari `dari`. */
function letak(kata: readonly string[], cari: readonly string[], dari = 0): number {
  for (let i = dari; i + cari.length <= kata.length; i++) if (cari.every((c, j) => kata[i + j] === c)) return i;
  return -1;
}

/** Data diri di satu anak kalimat Mandarin: nama, umur, asal, tempat tinggal, dan hobi pelajar sendiri. */
function isianZh(k: readonly string[], nama: readonly string[], bunyi: (t: string) => string): Isian[] {
  const { namaZh, tempatZh } = slotZh(bunyi);
  const hasil: Isian[] = [];
  const sisa = (depan: string): readonly string[] => {
    const i = letak(k, [...depan]);
    return i < 0 ? [] : k.slice(i + [...depan].length);
  };
  for (const depan of ['我叫', '我名字是']) {
    if (letak(sisa(depan), nama) === 0) hasil.push({ depan: [...depan], nilai: nama, sah: namaZh });
  }
  const umur = k.indexOf('岁');
  let awal = umur;
  while (awal > 0 && k[awal - 1]!.startsWith('#')) awal--;
  if (umur > awal) hasil.push({ depan: [], jangkar: '岁', nilai: k.slice(awal, umur), sah: angkaSaja });
  const asal = /^我?是$/.test(k.slice(0, k.indexOf('是') + 1).join('')) ? sisa('是') : [];
  const orang = asal.indexOf('人');
  if (orang > 0) hasil.push({ depan: ['是'], jangkar: '人', nilai: asal.slice(0, orang), sah: tempatZh });
  // Kalimat tentang menyangkal ("不喜欢") tidak diberi isian.
  if (k.some((x) => NEGASI_ZH.has(x))) return hasil;
  for (const [depan, sah] of [['住在', tempatZh], ['来自', tempatZh], ['喜欢', hobiZh], ['爱好是', hobiZh]] as const) {
    const nilai = sisa(depan);
    if (nilai.length) hasil.push({ depan: [...depan], nilai, sah });
  }
  return hasil;
}

/** Data diri di satu anak kalimat Inggris. */
function isianEn(k: readonly string[], nama: readonly string[]): Isian[] {
  const hasil: Isian[] = [];
  const cari = (depan: string): { depan: string[]; nilai: string[] } | null => {
    const d = depan.split(' ');
    const i = letak(k, d);
    if (i < 0) return null;
    const sisa = k.slice(i + d.length);
    const sampai = sisa.indexOf('and');
    return { depan: d, nilai: sampai < 0 ? sisa : sisa.slice(0, sampai) };
  };
  for (const depan of ['my name is', 'i am', 'this is']) {
    const c = cari(depan);
    if (c && letak(c.nilai, nama) === 0) hasil.push({ ...c, sah: namaEn });
  }
  for (const [depan, sah] of [['i am from', tempatEn], ['i live in', tempatEn], ['i like', hobiEn], ['i love', hobiEn], ['i enjoy', hobiEn]] as const) {
    const c = cari(depan);
    if (c && c.nilai.length) hasil.push({ ...c, sah });
  }
  const bangsa = cari('i am');
  if (bangsa?.nilai[0] === 'indonesian') hasil.push({ depan: bangsa.depan, nilai: ['indonesian'], sah: bangsaEn });
  const umur = k.findIndex((x, i) => x.startsWith('year') && k[i + 1] === 'old');
  let awal = umur;
  while (awal > 0 && k[awal - 1]!.startsWith('#')) awal--;
  if (umur > awal) hasil.push({ depan: [], jangkar: k[umur]!, nilai: k.slice(awal, umur), sah: angkaSaja });
  return hasil;
}

/** Ucapan apa adanya, ditambah versi yang isian bebasnya diganti isi contoh. */
function gantiIsian(a: Aturan, ucap: readonly string[], isian: readonly Isian[]): readonly (readonly string[])[] {
  let semua: (readonly string[])[] = [ucap];
  for (const { depan, jangkar, nilai, sah } of isian) {
    if (!sah(nilai)) continue;
    const baru: (readonly string[])[] = [];
    for (const u of semua) {
      for (let i = 0; i < u.length; i++) {
        if (depan.length && letak(u, depan, i) !== i) continue;
        const mulai = i + depan.length;
        for (let n = 1; n <= a.maksIsi && mulai + n <= u.length; n++) {
          if (jangkar !== undefined && u[mulai + n] !== jangkar) continue;
          const isi = u.slice(mulai, mulai + n);
          if (isi.some((x) => a.negasi.has(x))) break;
          if (!sah(isi)) continue;
          baru.push([...u.slice(0, mulai), ...nilai, ...u.slice(mulai + n)]);
        }
      }
    }
    semua = [...semua, ...baru];
  }
  return semua;
}

/**
 * Ucapan atau ketikan cocok dengan kalimat sasaran (Mandarin atau Inggris). Bila `pelajar` diberikan (naskah Video
 * Call), data diri di kalimat sasaran (nama, umur, asal, hobi) boleh diisi dengan milik pelajar sendiri.
 */
export function jawabanCocok(penilai: SpeechGrader, ucap: string, harap: string, pelajar?: LearnerName): boolean {
  const zh = punyaHanzi(harap);
  const a = zh ? aturanZh(penilai) : ATURAN_EN;
  const didengar = saring(a.urai(ucap), a.ringan);
  const nama = pelajar ? saring(a.urai(zh ? pelajar.hz : pelajar.id), a.ringan) : [];
  // "I am a ..." menyebut pekerjaan atau benda, bukan nama.
  const berartikel = !zh && /\b(am|is|i['’]?m)\s+(a|an|the)\b/i.test(ucap);
  // Kalimat tentang orang ketiga bukan data diri pelajar.
  const ORANG_KETIGA = /[他她]|\b(he|she)\b/i;
  const orangLain = ORANG_KETIGA.test(ucap) && !ORANG_KETIGA.test(harap);
  return pilihanSasaran(penilai, harap).some((teks) => {
    const sasaran = saring(a.urai(teks), a.ringan);
    if (sasaran.length === 0) return true;
    const isian = pelajar === undefined || orangLain ? [] : teks.split(/[，。！？；：,.!?;:…]+/)
      // Data diri orang lain (dia, kamu) tidak bebas.
      .filter((k) => !/[他她你]|\b(he|she)\b/i.test(k))
      .flatMap((k) => (zh ? isianZh(saring(a.urai(k), a.ringan), nama, a.bunyi) : isianEn(saring(a.urai(k), a.ringan), nama)))
      .filter((i) => !(berartikel && i.sah === namaEn));
    // Subjek "我" boleh tidak diucapkan ("很好", "不忙").
    const bentuk = sasaran[0] === '我' && sasaran.length > 1 ? [sasaran, sasaran.slice(1)] : [sasaran];
    return gantiIsian(a, didengar, isian).some((u) => bentuk.some((s) => dekat(a, s, a.tanpaSopan([...u], s))));
  });
}
