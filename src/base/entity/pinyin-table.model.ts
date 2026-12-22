// Tabel pinyin per aksara Hanzi. Dibuat oleh `tools/bangun-pinyin.mjs` dari hanzi.sqlite repo iOS
// (public/data/pinyin.json) dan dipakai penilai ucapan serta penulisan pinyin nama Mandarin pelajar.
// Satu aksara punya satu bacaan (bacaan pertama di kamus), jadi aksara berbunyi ganda hanya dihitung satu bunyi.

/** Bentuk berkas `pinyin.json`: bacaan ber-nada -> daftar aksara yang punya bacaan itu. */
export interface DataPinyin {
  versi: number;
  suku: Record<string, string>;
}

/** Membuang tanda nada dan titik di atas huruf ("nǚ" jadi "nu"), lalu huruf kecil; hanya huruf yang dipertahankan. */
export function tanpaNada(teks: string): string {
  return teks.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^\p{L}]/gu, '');
}

/** Memeriksa bentuk data pinyin. Galat bila salah supaya aplikasi tidak memakai tabel rusak. */
export function periksaPinyin(data: unknown): DataPinyin {
  if (typeof data !== 'object' || data === null) throw new Error('Tabel pinyin tidak valid: bukan objek');
  const { versi, suku } = data as Record<string, unknown>;
  if (versi !== 1) throw new Error('Tabel pinyin tidak valid: versi tidak dikenal');
  if (typeof suku !== 'object' || suku === null || Array.isArray(suku)) throw new Error('Tabel pinyin tidak valid: daftar suku kata hilang');
  for (const [k, v] of Object.entries(suku)) {
    if (typeof v !== 'string' || v === '' || k === '') throw new Error(`Tabel pinyin tidak valid: isi "${k}" rusak`);
  }
  return { versi, suku: suku as Record<string, string> };
}

/** Pencarian pinyin sebuah aksara. */
export class PinyinTable {
  /** aksara -> bacaan ber-nada. */
  private readonly nadaPer = new Map<string, string>();
  /** aksara -> bacaan tanpa nada. */
  private readonly polosPer = new Map<string, string>();
  /** bacaan tanpa nada -> aksaranya. */
  private readonly aksaraPer = new Map<string, string>();

  /** Membangun tabel dari `suku` (bacaan ber-nada -> aksara). Tabel kosong boleh: semua aksara dianggap tak dikenal. */
  constructor(suku: Readonly<Record<string, string>> = {}) {
    for (const [bacaan, aksara] of Object.entries(suku)) {
      const polos = tanpaNada(bacaan);
      this.aksaraPer.set(polos, (this.aksaraPer.get(polos) ?? '') + aksara);
      for (const a of aksara) {
        this.nadaPer.set(a, bacaan);
        this.polosPer.set(a, polos);
      }
    }
  }

  /** Jumlah aksara di tabel. */
  get ukuran(): number { return this.nadaPer.size; }

  /** Bacaan ber-nada satu aksara ("nǐ"), atau undefined bila tidak ada di tabel. */
  nada(aksara: string): string | undefined { return this.nadaPer.get(aksara); }

  /** Bacaan tanpa nada satu aksara ("ni"), atau undefined bila tidak ada di tabel. */
  polos(aksara: string): string | undefined { return this.polosPer.get(aksara); }

  /** Semua aksara berbacaan itu (tanpa nada); kosong bila bukan suku kata. */
  aksara(polos: string): string { return this.aksaraPer.get(polos) ?? ''; }

  /** Pinyin ber-nada sebuah teks Hanzi, disambung tanpa spasi ("lǐmíng"). Aksara yang tak dikenal dipakai apa adanya. */
  teks(hanzi: string): string {
    return [...hanzi].map((a) => this.nadaPer.get(a) ?? a).join('');
  }
}
