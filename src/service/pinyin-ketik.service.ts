// Jawaban Video Call Mandarin yang diketik dalam pinyin: ketikan diubah menjadi Hanzi, lalu dinilai dengan aturan
// yang sama dengan jawaban Hanzi (`jawabanCocok`). Tanda nada, spasi, huruf besar, dan tanda baca diabaikan; ü boleh
// ditulis v atau u. Bacaan diambil dari tabel pinyin dan pinyin yang tertulis di naskah.
import type { LearnerName } from '@base/entity/learner-name.model';
import type { PinyinTable } from '@base/entity/pinyin-table.model';
import { TEMPAT_ZH } from './data-diri.service';
import { jawabanCocok } from './kecocokan-jawaban.service';
import type { SpeechGrader } from './speech-grader.service';
import { normalisasiPinyin } from './teks-panggilan.service';

/** Satu aksara, kata Latin, atau deretan digit dari kalimat Hanzi, beserta cara mengetiknya. */
interface Satuan { teks: string; bacaan: readonly string[] }

/** Huruf dan digit ketikan tanpa pemisah; `batas` = letak bekas spasi dan tanda baca. */
interface Ketikan { huruf: string; batas: ReadonlySet<number> }

/** Kata yang dikenal untuk obrolan bebas: ketikan -> Hanzi dan suku katanya. */
export type KamusKetik = ReadonlyMap<string, { hz: string; suku: readonly string[] }>;

/** Satu potongan hasil urai ketikan. */
interface Potong {
  awal: number;
  akhir: number;
  suku: string;
  /** Hanzi yang sudah pasti; kosong untuk suku kata yang tidak ada di kalimat sasaran atau kamus. */
  hz?: string;
  jenis: 'sasaran' | 'kata' | 'asing' | 'latin' | 'angka';
}

const PANJANG_SUKU = 6;
const HAN = /^[\u3400-\u9fff]$/u;
const POLA_SATUAN = /[\u3400-\u9fff]|[\p{Script=Latin}\p{M}]+|\d+/gu;

/** Hanzi untuk suku kata di luar sasaran yang berpengaruh ke penilaian: negasi, kata sopan, dan kata kecil. */
const BAKU: Readonly<Record<string, string>> = {
  bu: '不', mei: '没', bie: '别', zai: '在', xie: '谢', qing: '请', ni: '你', wo: '我', ta: '他', shi: '是', you: '有',
  yi: '一', a: '啊', ya: '呀', ne: '呢', la: '啦', o: '哦', le: '了', de: '的', ge: '个', r: '儿', hen: '很',
  ye: '也', dou: '都', jiu: '就', shei: '谁', dei: '得', zhei: '这',
};
/** Partikel yang hanya dianggap partikel di akhir kalimat ("ma" di tengah kalimat bisa 妈, "ba" bisa 爸). */
const BAKU_AKHIR: Readonly<Record<string, string>> = { ma: '吗', ba: '吧' };

const ANGKA: Readonly<Record<string, string>> = {
  ling: '零', yao: '幺', er: '二', san: '三', si: '四', wu: '五', liu: '六', qi: '七', ba: '八', jiu: '九', shi: '十',
  bai: '百', qian: '千', wan: '万', liang: '两',
};
/** Suku kata di luar sasaran yang selalu dibaca angka, supaya angka yang salah tidak lolos. */
const PASTI_ANGKA = new Set(['ling', 'er', 'san', 'si', 'wu', 'liu', 'qi', 'liang']);
/** Suku kata yang pasti menandakan bilangan bila berada di sebelahnya ("yi" dan "shi" terlalu sering berarti lain). */
const TETANGGA_ANGKA = new Set(['ling', 'er', 'san', 'si', 'wu', 'liu', 'qi', 'jiu', 'liang', 'bai', 'qian']);
/** Kata bantu bilangan sesudah angka. */
const SATUAN_HITUNG = new Set(['ge', 'sui', 'kuai', 'dian', 'jin', 'kou', 'zhi', 'ben', 'tian', 'nian', 'yue', 'hao',
  'ci', 'fen', 'mao', 'yuan', 'bei', 'ping', 'zhang', 'tiao', 'jian']);
/** Aksara yang punya arti khusus bagi penilai, jadi tidak boleh mewakili suku kata lain. */
const KHUSUS = new Set('零〇一幺二两三四五六七八九十百千万亿不没别別未啊呀吧呢吗嘛啦哦噢嗯呃哎哟唉喔呗了的得儿个很也都就谢请');

/** Potongan huruf dan digit dari ketikan. */
function uraiKetikan(teks: string): Ketikan {
  const batas = new Set<number>();
  let huruf = '';
  for (const potong of teks.split(/[^\p{L}\p{M}\p{N}]+/u)) {
    // Digit disimpan apa adanya ("13 sui"); selebihnya huruf tanpa nada, ü dan v menjadi u.
    huruf += potong.split(/(\d+)/).map((p) => (/^\d+$/.test(p) ? p : normalisasiPinyin(p))).join('');
    batas.add(huruf.length);
  }
  return { huruf, batas };
}

/** Ada batas kata di dalam rentang (bukan di ujungnya). */
function terbelah(k: Ketikan, awal: number, akhir: number): boolean {
  for (let i = awal + 1; i < akhir; i++) if (k.batas.has(i)) return true;
  return false;
}

/** Akhiran erhua dan bacaan lisan yang bukan bacaan pertama aksara mana pun di tabel. */
const SUKU_TAMBAHAN = new Set(['r', 'shei', 'dei', 'zhei']);

/** Semua suku kata yang dikenal. */
const sukuSah = (tabel: PinyinTable, s: string): boolean => SUKU_TAMBAHAN.has(s) || tabel.aksara(s) !== '';

/** Suku kata tiap aksara menurut pinyin naskah, supaya bacaan ganda (长, 了, 还) ikut naskah. Null bila tak sejajar. */
function bacaanNaskah(teks: readonly string[], py: string, tabel: PinyinTable): string[] | null {
  const k = uraiKetikan(py);
  const ingat = new Map<string, { biaya: number; suku: string[] } | null>();
  const cari = (n: number, i: number): { biaya: number; suku: string[] } | null => {
    if (n === teks.length) return i === k.huruf.length ? { biaya: 0, suku: [] } : null;
    const kunci = `${n},${i}`;
    const lama = ingat.get(kunci);
    if (lama !== undefined) return lama;
    const t = teks[n]!;
    let terbaik: { biaya: number; suku: string[] } | null = null;
    const coba = (suku: string, biaya: number): void => {
      if (!k.huruf.startsWith(suku, i)) return;
      const sisa = cari(n + 1, i + suku.length);
      if (sisa && (!terbaik || sisa.biaya + biaya < terbaik.biaya)) terbaik = { biaya: sisa.biaya + biaya, suku: [suku, ...sisa.suku] };
    };
    if (HAN.test(t)) {
      const biasa = tabel.polos(t);
      for (let p = 1; p <= PANJANG_SUKU && i + p <= k.huruf.length; p++) {
        const suku = k.huruf.slice(i, i + p);
        if (sukuSah(tabel, suku) && !terbelah(k, i, i + p)) coba(suku, suku === biasa || (t === '儿' && suku === 'r') ? 0 : 1);
      }
    } else coba(normalisasiPinyin(t) || t, 0);
    ingat.set(kunci, terbaik);
    return terbaik;
  };
  return cari(0, 0)?.suku ?? null;
}

/** Satuan bunyi kalimat sasaran. */
function satuanDari(hz: string, py: string, tabel: PinyinTable): Satuan[] {
  const teks = hz.match(POLA_SATUAN) ?? [];
  const naskah = py ? bacaanNaskah(teks, py, tabel) : null;
  return teks.map((t, i) => {
    const bacaan = [HAN.test(t) ? tabel.polos(t) : normalisasiPinyin(t) || t, naskah?.[i], t === '儿' ? 'r' : undefined];
    return { teks: t, bacaan: [...new Set(bacaan.filter((b): b is string => Boolean(b)))] };
  });
}

/**
 * Menyejajarkan ketikan dengan kalimat sasaran dan kamus: paling sedikit suku kata asing dan satuan sasaran yang
 * terlewat. Huruf yang bukan pinyin (nama asing) dibiarkan sebagai kata Latin.
 */
function sejajarkan(k: Ketikan, sasaran: readonly Satuan[], kamus: KamusKetik, tabel: PinyinTable): Potong[] {
  const n = k.huruf.length;
  const m = sasaran.length;
  const panjangKata = Math.max(0, ...[...kamus.keys()].map((x) => x.length));
  const biaya = Array.from({ length: n + 1 }, () => new Array<number>(m + 1).fill(Infinity));
  const jejak: ({ i: number; j: number; potong: Potong[] } | null)[][] = Array.from({ length: n + 1 }, () => new Array(m + 1).fill(null));
  biaya[0]![0] = 0;
  const jalan = (i: number, j: number, ni: number, nj: number, tambah: number, potong: Potong[]): void => {
    const b = biaya[i]![j]! + tambah;
    if (b >= biaya[ni]![nj]!) return;
    biaya[ni]![nj] = b;
    jejak[ni]![nj] = { i, j, potong };
  };
  for (let i = 0; i <= n; i++) {
    for (let j = 0; j <= m; j++) {
      if (biaya[i]![j] === Infinity) continue;
      // Satuan sasaran yang tidak diketik.
      if (j < m) jalan(i, j, i, j + 1, 1, []);
      if (i === n) continue;
      const s = sasaran[j];
      if (s) {
        for (const b of s.bacaan) {
          // Kata Latin (nama) boleh diketik terpisah-pisah, suku kata Hanzi tidak.
          if (k.huruf.startsWith(b, i) && (!HAN.test(s.teks) || !terbelah(k, i, i + b.length))) {
            jalan(i, j, i + b.length, j + 1, 0, [{ awal: i, akhir: i + b.length, suku: b, hz: s.teks, jenis: 'sasaran' }]);
          }
        }
      }
      for (let p = 1; p <= panjangKata && i + p <= n; p++) {
        const kata = kamus.get(k.huruf.slice(i, i + p));
        if (!kata) continue;
        let a = i;
        const potong = kata.suku.map((suku, u): Potong => ({ awal: a, akhir: (a += suku.length), suku, hz: [...kata.hz][u]!, jenis: 'kata' }));
        if (potong.every((x) => !terbelah(k, x.awal, x.akhir))) jalan(i, j, i + p, j, 1, potong);
      }
      const digit = /^\d+/.exec(k.huruf.slice(i))?.[0];
      if (digit) jalan(i, j, i + digit.length, j, 1, [{ awal: i, akhir: i + digit.length, suku: digit, hz: digit, jenis: 'angka' }]);
      for (let p = 1; p <= PANJANG_SUKU && i + p <= n; p++) {
        const suku = k.huruf.slice(i, i + p);
        if (sukuSah(tabel, suku) && !terbelah(k, i, i + p)) jalan(i, j, i + p, j, 3, [{ awal: i, akhir: i + p, suku, jenis: 'asing' }]);
      }
      let akhir = i + 1;
      while (akhir < n && !k.batas.has(akhir)) akhir++;
      jalan(i, j, akhir, j, 3 + 4 * (akhir - i), [{ awal: i, akhir, suku: k.huruf.slice(i, akhir), jenis: 'latin' }]);
    }
  }
  const hasil: Potong[] = [];
  for (let i = n, j = m, x = jejak[i]![j]; x; x = jejak[i]![j]) {
    hasil.unshift(...x.potong);
    ({ i, j } = x);
  }
  return hasil;
}

/** Hanzi untuk suku kata di luar sasaran, dilihat dari tetangganya. */
function hanziAsing(p: readonly Potong[], i: number, tabel: PinyinTable): string {
  const { suku } = p[i]!;
  const sebelum = p[i - 1];
  const sesudah = p[i + 1];
  const angka = ANGKA[suku];
  if (angka !== undefined) {
    const sebelah = [sebelum, sesudah].some((x) => x !== undefined && (x.jenis === 'angka' || TETANGGA_ANGKA.has(x.suku)));
    // Selebihnya (shi, ba, jiu, ...) angka hanya bila berdampingan dengan bilangan atau kata bantunya.
    if (PASTI_ANGKA.has(suku) || sebelah || (sesudah !== undefined && SATUAN_HITUNG.has(sesudah.suku))) return angka;
  }
  if (!sesudah && BAKU_AKHIR[suku] !== undefined) return BAKU_AKHIR[suku]!;
  return BAKU[suku] ?? [...tabel.aksara(suku)].find((c) => !KHUSUS.has(c)) ?? suku;
}

/** Nama sesudah "叫" atau "名字是" dibiarkan sebagai satu kata, supaya "Budi" tidak terbaca 不. */
function satukanNama(k: Ketikan, p: Potong[]): Potong[] {
  for (let i = 1; i < p.length; i++) {
    const depan = p.slice(Math.max(0, i - 3), i).map((x) => x.hz ?? '').join('');
    if (!depan.endsWith('叫') && !depan.endsWith('名字是')) continue;
    let j = i + 1;
    while (j < p.length && !k.batas.has(p[j]!.awal)) j++;
    const kata = p.slice(i, j);
    if (kata.length >= 2 && k.batas.has(p[i]!.awal) && !kata.every((x) => x.jenis === 'sasaran' || x.jenis === 'kata')) {
      p.splice(i, kata.length, { awal: p[i]!.awal, akhir: p[j - 1]!.akhir, suku: k.huruf.slice(p[i]!.awal, p[j - 1]!.akhir), jenis: 'latin' });
    }
  }
  return p;
}

/**
 * Kota dan negara sesudah "住在", "来自", atau "是" dikenali utuh, supaya "ya" di "Yajiada" tidak terbaca partikel 呀
 * dan "mei" di "Meiguo" tidak terbaca negasi 没.
 */
function satukanTempat(k: Ketikan, p: Potong[], tabel: PinyinTable): Potong[] {
  const tempat = [...TEMPAT_ZH].map((hz) => ({ hz, suku: [...hz].map((c) => tabel.polos(c) ?? c) }))
    .sort((a, b) => b.suku.join('').length - a.suku.join('').length);
  for (let i = 1; i < p.length; i++) {
    const depan = p.slice(Math.max(0, i - 2), i).map((x) => x.hz ?? '').join('');
    if (!/(住在|来自|是)$/.test(depan)) continue;
    const awal = p[i]!.awal;
    const cocok = tempat.find((t) => k.huruf.startsWith(t.suku.join(''), awal)
      && p.some((x) => x.akhir === awal + t.suku.join('').length));
    if (!cocok) continue;
    const j = p.findIndex((x) => x.akhir === awal + cocok.suku.join('').length);
    if (p.slice(i, j + 1).every((x) => x.jenis === 'sasaran')) continue;
    let a = awal;
    p.splice(i, j + 1 - i, ...cocok.suku.map((suku, u): Potong => ({ awal: a, akhir: (a += suku.length), suku, hz: [...cocok.hz][u]!, jenis: 'kata' })));
  }
  return p;
}

/** Potongan menjadi kalimat yang bisa dinilai. */
function rangkai(p: readonly Potong[], tabel: PinyinTable): string {
  return p.map((x, i) => {
    if (x.jenis === 'latin') return ` ${x.suku} `;
    const hz = x.hz ?? hanziAsing(p, i, tabel);
    return /^[\dA-Za-z]/.test(hz) ? ` ${hz} ` : hz;
  }).join('').replace(/\s+/g, ' ').trim();
}

/** Ketikan pinyin cocok dengan baris naskah, dengan aturan negasi, angka, dan kata isi yang sama dengan Hanzi. */
export function jawabanPinyinCocok(
  penilai: SpeechGrader, tabel: PinyinTable, teks: string, baris: { hz: string; py?: string }, pelajar?: LearnerName,
): boolean {
  const k = uraiKetikan(teks);
  if (k.huruf === '') return false;
  // Cara baca dalam kurung, mis. "侬好"(nóng hǎo), tidak perlu diketik dua kali.
  const hz = baris.hz.replace(/[(（][\p{Script=Latin}\p{M}\s]+[)）]/gu, '');
  const potong = satukanTempat(k, satukanNama(k, sejajarkan(k, satuanDari(hz, baris.py ?? '', tabel), new Map(), tabel)), tabel);
  return jawabanCocok(penilai, rangkai(potong, tabel), hz, pelajar);
}

/** Kamus obrolan bebas dari kalimat (dipecah menurut kata di pinyinnya) dan kata kunci. Yang lebih dulu menang. */
export function kamusKetik(kalimat: readonly { hz: string; py?: string }[], tabel: PinyinTable): KamusKetik {
  const kamus = new Map<string, { hz: string; suku: string[] }>();
  const tambah = (hz: string, suku: string[]): void => {
    const kunci = suku.join('');
    if (kunci && !kamus.has(kunci)) kamus.set(kunci, { hz, suku });
  };
  for (const [suku, hz] of Object.entries({ ...BAKU, ...BAKU_AKHIR })) tambah(hz, [suku]);
  for (const { hz, py } of kalimat) {
    const aksara = [...hz].filter((c) => HAN.test(c));
    const suku = (py ? bacaanNaskah(aksara, py, tabel) : null) ?? aksara.map((c) => tabel.polos(c) ?? '');
    // Tanpa pinyin (kata kunci), seluruhnya dianggap satu kata.
    if (!py) {
      tambah(aksara.join(''), suku);
      continue;
    }
    const k = uraiKetikan(py);
    let awal = 0;
    let letak = 0;
    suku.forEach((s, i) => {
      letak += s.length;
      if (!k.batas.has(letak) && i < suku.length - 1) return;
      tambah(aksara.slice(awal, i + 1).join(''), suku.slice(awal, i + 1));
      awal = i + 1;
    });
  }
  return kamus;
}

/**
 * Hanzi dari ketikan pinyin di obrolan bebas; null bila ketikannya tidak tampak seperti pinyin (suku kata yang
 * dikenal kurang dari tiga kali yang tidak dikenal), supaya bahasa lain tetap diminta menjawab dalam bahasa Mandarin.
 */
export function hanziDariPinyin(teks: string, kamus: KamusKetik, tabel: PinyinTable): string | null {
  const k = uraiKetikan(teks);
  const potong = satukanNama(k, sejajarkan(k, [], kamus, tabel));
  const dikenal = potong.filter((p) => p.jenis === 'kata' || p.jenis === 'angka').length;
  const asing = potong.length - dikenal;
  return dikenal >= 1 && dikenal >= 3 * asing ? rangkai(potong, tabel) : null;
}
