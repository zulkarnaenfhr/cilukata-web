// Kamus dan data goresan, port `HanziDB` di iOS. Datanya potongan JSON hasil `tools/bangun-kamus.py`, diambil lewat
// `PemuatKamus` hanya sebanyak yang dibutuhkan. Cara mencari dan urutan hasil mengikuti kueri SQL di HanziDB.swift.
// Mode Anak (`restricted`) memakai tanda dari daftar aman yang sudah ada di tiap baris: kata disembunyikan atau artinya
// diganti, aksara disembunyikan atau keterangannya diganti, dan kalimat bertema terlarang dibuang.
//
// Perbedaan kecil dengan iOS, demi hemat unduhan: arti Inggris paling banyak 40 hasil (iOS 60), dipilih dari daftar
// per kata Inggris yang memuat paling banyak 60 kata.
import type {
  BarisHuruf, BarisKalimat, BarisKata, DaftarHuruf, DataGoresan, EntriKamus, IndeksKamus, InfoHuruf, KalimatContoh,
} from '@base/entity/kamus.model';
import { nada, polos } from '@base/helper/util/pinyin-cari.util';
import { adaHanzi } from '@base/helper/util/teks.util';
import type { PemuatKamus } from '@resolver/kamus.resolver';
import { ContentFilter } from './content-filter.service';

/** Potongan hasil pemenggalan kalimat. */
export interface Token {
  id: number;
  text: string;
  entry: EntriKamus | null;
}

/** Kata Inggris yang terlalu umum untuk dipakai mencari daftar (dipakai hanya bila tidak ada kata lain). */
const KATA_UMUM = new Set(['to', 'a', 'an', 'the', 'of', 'in', 'on', 'at', 'for', 'and', 'or', 'be', 'is', 'sb', 'sth', 'with', 'one']);
/**
 * Paling banyak berkas `baris/` (500 kata per berkas, sekitar 18 KB terkompres) yang diambil untuk satu daftar hasil.
 * Calon sudah terurut dari yang paling cocok, jadi yang terlewat hanya ekor daftarnya.
 */
const MAKS_POTONGAN = 24;

/** Indeks potongan terakhir yang kunci pertamanya tidak lebih besar dari `kunci` (0 bila semua lebih besar). */
function potonganKe(awal: readonly string[], kunci: string, banding: (a: string, b: string) => boolean): number {
  let i = 0;
  while (i + 1 < awal.length && banding(awal[i + 1]!, kunci)) i++;
  return i;
}

/** Urutan teks menurut satuan UTF-16 (sama dengan urutan Python untuk pinyin dan kata Inggris). */
const tidakLebih = (a: string, b: string): boolean => a <= b;
/** Urutan menurut kode aksara (benar juga untuk aksara di luar bidang dasar). */
const kodeTidakLebih = (a: string, b: string): boolean => a.codePointAt(0)! <= b.codePointAt(0)!;

/** Teks arti dengan pemisah menjadi spasi, diapit spasi, supaya bisa dicocokkan dari awal kata. */
const kataKata = (teks: string, pemisah: RegExp): string => ` ${teks.toLowerCase().replace(pemisah, ' ')} `;
/** Pemisah di arti Indonesia dan Inggris, sama dengan `replace` di kueri iOS. */
const PEMISAH_IDN = /[,;(/]/g;
const PEMISAH_EN = /[/;(,]/g;

/** Kata Inggris di kata kunci, dipecah seperti saat indeks dibuat. */
const pecahInggris = (q: string): string[] => q.split(/[\s/;(),.:!?"]+/).filter((t) => t.length >= 2);

/** Panjang dalam aksara (bukan satuan UTF-16). */
const panjang = (s: string): number => [...s].length;

/** Kamus untuk satu mode (penuh atau anak). */
export class HanziDB {
  constructor(private readonly pemuat: PemuatKamus, readonly restricted: boolean) {}

  // ---- baris dan potongan ----

  /** Satu baris menjadi entri menurut mode, atau null bila disembunyikan. */
  private entri_(b: BarisKata): EntriKamus | null {
    const anak = this.restricted ? b[8] : undefined;
    if (anak === 0) return null;
    return {
      id: b[0], simp: b[1], trad: b[2] || b[1], py: b[3], en: anak ?? b[4],
      ...(b[5] ? { idn: b[5] } : {}), ...(b[6] ? { cls: b[6] } : {}), book: b[7] === 1,
    };
  }

  /** Baris semua potongan `py/` yang memuat kata berawalan salah satu aksara. */
  private async barisAwal(aksara: readonly string[]): Promise<BarisKata[]> {
    const awal = await this.pemuat.ambil<Record<string, number[]>>('awal.json');
    const nomor = [...new Set(aksara.flatMap((c) => awal[c] ?? []))].sort((a, b) => a - b);
    return (await Promise.all(nomor.map((i) => this.potonganPy(i)))).flat();
  }

  private potonganPy(i: number): Promise<BarisKata[]> {
    return this.pemuat.ambil<BarisKata[]>(`py/${String(i).padStart(3, '0')}.json`);
  }

  /** Entri menurut id (urutan daftar id dipertahankan; yang disembunyikan hilang), dalam batas `MAKS_POTONGAN` berkas. */
  private async entriId(daftar: readonly number[]): Promise<EntriKamus[]> {
    const { barisPerBerkas: n } = await this.pemuat.indeks();
    const berkas = new Set<number>();
    const ids = daftar.filter((id) => {
      const i = Math.floor(id / n);
      if (!berkas.has(i) && berkas.size >= MAKS_POTONGAN) return false;
      berkas.add(i);
      return true;
    });
    const hasil = await Promise.all(ids.map(async (id) => {
      const potongan = await this.pemuat.ambil<BarisKata[]>(`baris/${String(Math.floor(id / n)).padStart(3, '0')}.json`);
      return this.entri_(potongan[id % n]!);
    }));
    return hasil.filter((e): e is EntriKamus => e !== null);
  }

  private saring(baris: readonly BarisKata[]): EntriKamus[] {
    return baris.map((b) => this.entri_(b)).filter((e): e is EntriKamus => e !== null);
  }

  // ---- pencarian ----

  /** Cari dengan Hanzi, pinyin (dengan atau tanpa nada), bahasa Indonesia, atau bahasa Inggris. */
  async search(mentah: string, batas = 80): Promise<EntriKamus[]> {
    const q = mentah.trim();
    if (!q) return [];
    const hasil: EntriKamus[] = [];
    const ada = new Set<number>();
    const tambah = (daftar: readonly EntriKamus[]): void => {
      for (const e of daftar) if (!ada.has(e.id)) { ada.add(e.id); hasil.push(e); }
    };

    if (adaHanzi(q)) {
      const semua = this.saring(await this.barisAwal([[...q][0]!]));
      const pendek = (a: EntriKamus, b: EntriKamus): number => panjang(a.simp) - panjang(b.simp) || a.id - b.id;
      tambah(semua.filter((e) => e.simp === q || e.trad === q).sort((a, b) => a.id - b.id).slice(0, 50));
      tambah(semua.filter((e) => e.simp.startsWith(q) || e.trad.startsWith(q)).sort(pendek).slice(0, 40));
      if (panjang(q) > 1) tambah((await this.segment(q)).map((t) => t.entry).filter((e): e is EntriKamus => e !== null));
      // Daftarnya sudah terurut terpendek dulu lalu yang paling umum, sama dengan iOS.
      tambah(await this.memuat(q, (await this.calonMemuat(q)).filter((id) => !ada.has(id)), 40));
      return hasil.slice(0, batas);
    }

    const kecil = q.toLowerCase();
    const [persis, awalan] = await this.cariPinyin(kecil);
    const [idn, en] = await Promise.all([this.cariIndonesia(kecil), this.cariInggris(kecil)]);
    tambah(persis.slice(0, 30));
    tambah(idn);
    tambah(en);
    tambah(awalan.slice(0, 30));
    tambah(persis.slice(30));
    return hasil.slice(0, batas);
  }

  /** Kata berpinyin sama persis, dan yang diawali pinyin itu (dua huruf ke atas). */
  private async cariPinyin(q: string): Promise<[EntriKamus[], EntriKamus[]]> {
    const p = polos(q);
    if (!p) return [[], []];
    const t = nada(q);
    const cocokNada = (e: EntriKamus): boolean => nada(e.py).slice(0, t.length).join() === t.join();
    const { py } = await this.pemuat.indeks();
    const pertama = potonganKe(py, p, tidakLebih);
    const nomor = [pertama];
    // Awalan bisa memanjang ke potongan sesudahnya (hanya dicari bila dua huruf ke atas).
    if (p.length >= 2) for (let i = pertama + 1; i < py.length && py[i]!.startsWith(p); i++) nomor.push(i);
    const semua = this.saring((await Promise.all(nomor.map((i) => this.potonganPy(i)))).flat());
    const persis = semua.filter((e) => polos(e.py) === p)
      .sort((a, b) => Number(b.book) - Number(a.book) || a.id - b.id).slice(0, 200).filter(cocokNada);
    const awalan = p.length < 2 ? [] : semua.filter((e) => { const x = polos(e.py); return x !== p && x.startsWith(p); })
      .sort((a, b) => polos(a.py).length - polos(b.py).length || a.id - b.id).slice(0, 150).filter(cocokNada);
    return [persis, awalan];
  }

  /** Arti Indonesia, dicocokkan dari awal kata. */
  private async cariIndonesia(q: string): Promise<EntriKamus[]> {
    const semua = this.saring(await this.pemuat.ambil<BarisKata[]>('id.json'));
    const nilai = (e: EntriKamus): number => {
      const idn = e.idn!.toLowerCase();
      return (idn === q ? 4 : 0) + (kataKata(idn, PEMISAH_IDN).includes(` ${q} `) ? 2 : 0) + (idn.startsWith(q) ? 1 : 0);
    };
    return semua.filter((e) => e.idn && kataKata(e.idn, PEMISAH_IDN).includes(` ${q}`))
      .sort((a, b) => nilai(b) - nilai(a) || a.id - b.id).slice(0, 40);
  }

  /** Arti Inggris: cari calon lewat daftar kata Inggris, lalu cocokkan dan urutkan seperti iOS. */
  private async cariInggris(q: string): Promise<EntriKamus[]> {
    const kata = pecahInggris(q);
    if (q.length < 2 || kata.length === 0) return [];
    const bermakna = kata.filter((k) => !KATA_UMUM.has(k));
    const pilihan = (bermakna.length ? bermakna : kata).reduce((a, b) => (b.length > a.length ? b : a));
    // Kata terakhir boleh belum selesai diketik; kata lain harus utuh.
    const awalan = pilihan === kata[kata.length - 1];
    const calon = (await this.idInggris(pilihan, awalan)).slice(0, 60);
    const persis = (e: EntriKamus): number => {
      const arti = `/${e.en.toLowerCase().replaceAll('; ', '/')}/`;
      return arti.includes(`/${q}/`) || arti.includes(`/to ${q}/`) ? 1 : 0;
    };
    const utuh = (e: EntriKamus): number => (kataKata(e.en, PEMISAH_EN).includes(` ${q} `) ? 1 : 0);
    return (await this.entriId(calon))
      .filter((e) => kataKata(e.en, PEMISAH_EN).includes(` ${q}`))
      .sort((a, b) => persis(b) - persis(a) || utuh(b) - utuh(a) || a.id - b.id)
      .slice(0, 40);
  }

  /** Id calon untuk satu kata Inggris: daftar kata yang persis, lalu (bila awalan) gabungan kata berawalan itu. */
  private async idInggris(kata: string, awalan: boolean): Promise<number[]> {
    const { en } = await this.pemuat.indeks();
    const pertama = potonganKe(en, kata, tidakLebih);
    const nomor = [pertama];
    if (awalan) for (let i = pertama + 1; i < en.length && en[i]!.startsWith(kata); i++) nomor.push(i);
    const daftar = (await Promise.all(nomor.map((i) => this.pemuat.ambil<[string, number[]][]>(`en/${String(i).padStart(3, '0')}.json`)))).flat();
    const persis = daftar.find(([k]) => k === kata)?.[1] ?? [];
    if (!awalan) return persis;
    const sudah = new Set(persis);
    const lain = new Set(daftar.filter(([k]) => k !== kata && k.startsWith(kata)).flatMap(([, ids]) => ids).filter((i) => !sudah.has(i)));
    return [...persis, ...[...lain].sort((a, b) => a - b)];
  }

  // ---- kata dan kalimat ----

  /** Semua bacaan sebuah kata (mis. 了 le / liǎo), kosakata buku dulu. */
  async readings(kata: string): Promise<EntriKamus[]> {
    if (!kata) return [];
    return this.saring(await this.barisAwal([[...kata][0]!]))
      .filter((e) => e.simp === kata || e.trad === kata)
      .sort((a, b) => Number(b.book) - Number(a.book) || a.id - b.id);
  }

  /** Entri dengan id tertentu di antara bacaan sebuah kata. */
  async entri(kata: string, id: number): Promise<EntriKamus | null> {
    return (await this.readings(kata)).find((e) => e.id === id) ?? null;
  }

  /** Bacaan yang paling umum untuk satu kata. */
  async bestEntry(kata: string): Promise<EntriKamus | null> {
    return (await this.readings(kata))[0] ?? null;
  }

  /** Id semua kata yang memuat satu aksara, terpendek dulu lalu yang paling umum. */
  private async idMemuat(ch: string): Promise<number[]> {
    const { isi }: IndeksKamus = await this.pemuat.indeks();
    const i = potonganKe(isi, ch, kodeTidakLebih);
    return (await this.pemuat.ambil<Record<string, number[]>>(`isi/${String(i).padStart(3, '0')}.json`))[ch] ?? [];
  }

  /** Id calon kata yang memuat potongan teks ini: kata yang memuat semua aksaranya (urutan `idMemuat`). */
  private async calonMemuat(q: string): Promise<number[]> {
    const daftar = await Promise.all([...new Set([...q].filter(adaHanzi))].map((c) => this.idMemuat(c)));
    if (daftar.length === 0) return [];
    const lain = daftar.slice(1).map((d) => new Set(d));
    return daftar[0]!.filter((id) => lain.every((s) => s.has(id)));
  }

  /** Kata yang benar-benar memuat potongan teks ini, menurut urutan `ids`, paling banyak `batas`. */
  private async memuat(q: string, ids: readonly number[], batas: number): Promise<EntriKamus[]> {
    // Untuk satu aksara semua calon pasti memuatnya, jadi cukup mengambil sebanyak yang ditampilkan.
    const calon = panjang(q) === 1 ? ids.slice(0, batas * 2) : ids;
    return (await this.entriId(calon)).filter((e) => e.simp.includes(q)).slice(0, batas);
  }

  /** Kata lain yang memuat kata atau aksara ini: kosakata buku dulu, lalu yang paling umum. */
  async wordsContaining(kata: string, batas = 30): Promise<EntriKamus[]> {
    const [calon, buku] = await Promise.all([this.calonMemuat(kata), this.pemuat.ambil<BarisKata[]>('id.json')]);
    const idBuku = new Set(buku.filter((b) => b[7] === 1).map((b) => b[0]));
    const urut = [...calon].sort((a, b) => Number(idBuku.has(b)) - Number(idBuku.has(a)) || a - b);
    return (await this.memuat(kata, urut, batas + 1)).filter((e) => e.simp !== kata).slice(0, batas);
  }

  /** Kalimat contoh yang memuat kata ini, yang terpendek dulu. */
  async sentences(kata: string, batas = 8): Promise<KalimatContoh[]> {
    const semua = await this.pemuat.ambil<BarisKalimat[]>('kalimat.json');
    return semua
      .filter(([, hz, , idn]) => hz.includes(kata) && hz !== kata && !(this.restricted && (ContentFilter.hasTrigger(hz) || ContentFilter.hasTrigger(idn))))
      .sort((a, b) => panjang(a[1]) - panjang(b[1]))
      .slice(0, batas)
      .map(([id, hz, py, idn]) => ({ id, hz, ...(py ? { py } : {}), ...(idn ? { idn } : {}) }));
  }

  // ---- pemenggalan ----

  /** Memecah teks menjadi kata dengan pencocokan terpanjang dari kamus (paling panjang 8 aksara). */
  async segment(teks: string): Promise<Token[]> {
    const aksara = [...teks];
    const baris = await this.barisAwal([...new Set(aksara.filter(adaHanzi))]);
    const cocok = new Map<string, EntriKamus>();
    const tersembunyi = new Set<string>();
    for (const b of baris) {
      const e = this.entri_(b);
      for (const k of [b[1], b[2]]) {
        if (!k) continue;
        if (!e) tersembunyi.add(k);
        else {
          const lama = cocok.get(k);
          if (!lama || Number(e.book) - Number(lama.book) > 0 || (e.book === lama.book && e.id < lama.id)) cocok.set(k, e);
        }
      }
    }
    for (const k of cocok.keys()) tersembunyi.delete(k);
    const potong = (a: number, b: number): string => aksara.slice(a, b).join('');
    /** Ada kata biasa yang mulai di dalam potongan ini dan berakhir sesudahnya ("你妈妈" = 你 + 妈妈). */
    const bersilang = (awal: number, n: number): boolean => {
      for (let i = awal + 1; i < awal + n; i++) {
        for (let j = awal + n + 1; j <= Math.min(i + 8, aksara.length); j++) if (cocok.has(potong(i, j))) return true;
      }
      return false;
    };

    const hasil: Token[] = [];
    let i = 0;
    while (i < aksara.length) {
      if (!adaHanzi(aksara[i]!)) {
        let j = i;
        while (j < aksara.length && !adaHanzi(aksara[j]!)) j++;
        hasil.push({ id: hasil.length, text: potong(i, j), entry: null });
        i = j;
        continue;
      }
      let kata = aksara[i]!;
      let entry: EntriKamus | null = null;
      for (let n = Math.min(8, aksara.length - i); n >= 1; n--) {
        const w = potong(i, i + n);
        if (tersembunyi.has(w)) {
          if (bersilang(i, n)) continue;
          kata = w;
          break;
        }
        const e = cocok.get(w);
        if (e) { kata = w; entry = e; break; }
      }
      hasil.push({ id: hasil.length, text: kata, entry });
      i += panjang(kata);
    }
    return hasil;
  }

  // ---- aksara dan goresan ----

  /** Aksara yang punya keterangan dan goresan (tanpa yang disembunyikan di Mode Anak). */
  async hurufBerdata(): Promise<Set<string>> {
    const d = await this.pemuat.ambil<DaftarHuruf>('daftar-huruf.json');
    const semua = new Set(d.huruf);
    if (this.restricted) for (const c of d.anakTersembunyi) semua.delete(c);
    return semua;
  }

  /** Baris satu aksara, atau null bila tidak ada atau disembunyikan. */
  private async baris_(ch: string): Promise<BarisHuruf | null> {
    if (panjang(ch) !== 1) return null;
    const { huruf } = await this.pemuat.indeks();
    const i = potonganKe(huruf, ch, kodeTidakLebih);
    const potongan = await this.pemuat.ambil<Record<string, BarisHuruf>>(`huruf/${String(i).padStart(3, '0')}.json`);
    const b = potongan[ch];
    return !b || (this.restricted && b[11] === 0) ? null : b;
  }

  /** Keterangan aksara. */
  async info(ch: string): Promise<InfoHuruf | null> {
    const b = await this.baris_(ch);
    if (!b) return null;
    const anak = this.restricted && b[11] ? b[11] : {};
    const def = anak.d ?? b[1];
    const ehint = anak.e ?? b[5];
    return {
      ch, py: b[0], strokeCount: b[8],
      ...(def ? { def } : {}), ...(b[2] ? { decomp: b[2] } : {}), ...(b[3] ? { radical: b[3] } : {}), ...(b[4] ? { etype: b[4] } : {}),
      ...(ehint ? { ehint } : {}), ...(b[6] ? { phonetic: b[6] } : {}), ...(b[7] ? { semantic: b[7] } : {}),
    };
  }

  /** Data urutan goresan; median diubah ke koordinat y ke bawah. */
  async strokes(ch: string): Promise<DataGoresan | null> {
    const b = await this.baris_(ch);
    if (!b) return null;
    return {
      outlines: b[9],
      medians: b[10].split(';').map((g) => g.split(' ').map((titik) => {
        const [x, y] = titik.split(',').map(Number) as [number, number];
        return { x, y: 900 - y };
      })),
    };
  }
}
