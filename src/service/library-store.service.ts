// Kata tersimpan (kartu hafalan berjadwal) dan catatan latihan menulis Hanzi, disimpan di `cilukata.library.v1`.
// Padanan `LibraryStore` di iOS (tanpa riwayat pencarian). Beda yang disengaja di web: "Atur ulang kemajuan"
// ikut menghapus isinya, karena tombol itu menghapus semua data belajar.
import { idKata } from '@base/helper/util/kata.util';
import { defaultStorage, type KeyValueStore } from '@base/security/storage.service';
import { storageKey, VersionedStore } from '@base/security/versioned-store.service';
import { jadwalBerikut, JEDA_KOTAK, type Penilaian } from './jadwal.service';

/** Tahap latihan menulis. */
export type ModeTulis = 'lihat' | 'jiplak' | 'ingatan';

/** Catatan satu aksara. */
export interface CatatanTulis {
  practiced: number;
  /** Kesalahan paling sedikit saat menulis dari ingatan; null bila belum pernah. */
  bestRecall: number | null;
  /** Kapan terakhir dilatih (ISO 8601). */
  last: string;
}

/** Satu kata tersimpan beserta jadwal ulangnya. */
export interface Kartu {
  word: string;
  py: string;
  meaning: string;
  /** Kotak pengulangan 0..6. */
  box: number;
  /** Jatuh tempo (md sejak 1970). */
  due: number;
  /** Saat disimpan (md sejak 1970). */
  added: number;
  reviews: number;
  lapses: number;
  /** Asal kata: kamus atau contoh di materi. Menentukan cara menyaringnya di Mode Anak. */
  asal: 'kamus' | 'materi';
}

/** Kata yang mau disimpan. */
export type KataBaru = Pick<Kartu, 'word' | 'py' | 'meaning' | 'asal'>;

/** Bentuk data yang disimpan (isi versi 1). Kolom `cards` ditambah di T23, jadi data lama boleh tanpanya. */
export interface LibraryData {
  writing: Record<string, CatatanTulis>;
  cards: Record<string, Kartu>;
}

/** Isi dari berkas cadangan: cadangan lama tidak punya `cards`. */
export type LibraryCadangan = Pick<LibraryData, 'writing'> & Partial<Pick<LibraryData, 'cards'>>;

/** Bulat dan tidak negatif. */
const cacah = (v: unknown): v is number => Number.isInteger(v) && (v as number) >= 0;

/** Angka waktu yang masuk akal. */
const waktu = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);

/** Kartu dari data tersimpan, atau null bila bentuknya salah. */
function periksaKartu(v: unknown): Kartu | null {
  const k = v as Partial<Kartu> | null;
  if (!k || typeof k.word !== 'string' || k.word === '' || typeof k.py !== 'string' || typeof k.meaning !== 'string') return null;
  if (!cacah(k.box) || k.box >= JEDA_KOTAK.length || !waktu(k.due) || !waktu(k.added) || !cacah(k.reviews) || !cacah(k.lapses)) return null;
  return { word: k.word, py: k.py, meaning: k.meaning, box: k.box, due: k.due, added: k.added, reviews: k.reviews, lapses: k.lapses, asal: k.asal === 'materi' ? 'materi' : 'kamus' };
}

/** Kartu-kartu yang sah; kuncinya dibuat ulang dari isinya. */
function periksaSemuaKartu(raw: unknown): Record<string, Kartu> {
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) return {};
  const hasil: Record<string, Kartu> = {};
  for (const v of Object.values(raw)) {
    const k = periksaKartu(v);
    if (k) hasil[idKata(k.word, k.py)] = k;
  }
  return hasil;
}

/** Memeriksa data tersimpan atau dari cadangan; catatan dan kartu yang tidak masuk akal dibuang. */
export function validateTulisan(raw: unknown): LibraryData | null {
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) return null;
  const writing = (raw as Record<string, unknown>).writing;
  if (typeof writing !== 'object' || writing === null || Array.isArray(writing)) return null;
  const hasil: LibraryData = { writing: {}, cards: periksaSemuaKartu((raw as Record<string, unknown>).cards) };
  for (const [ch, v] of Object.entries(writing as Record<string, unknown>)) {
    const c = v as Partial<CatatanTulis> | null;
    if (!c || !cacah(c.practiced)) continue;
    hasil.writing[ch] = { practiced: c.practiced, bestRecall: cacah(c.bestRecall) ? c.bestRecall : null, last: typeof c.last === 'string' ? c.last : '' };
  }
  return hasil;
}

/** Penyimpanan kartu dan catatan latihan. Setiap perubahan langsung ditulis. */
export class LibraryStore {
  private data: LibraryData;
  private readonly store: VersionedStore<LibraryData>;
  private readonly listeners = new Set<() => void>();
  /** False bila penulisan terakhir gagal. */
  saveOk = true;

  constructor(storage: KeyValueStore = defaultStorage(), private readonly clock: () => Date = () => new Date()) {
    this.store = new VersionedStore<LibraryData>({ key: storageKey('library'), version: 1, validate: validateTulisan, storage });
    this.data = this.store.load().data ?? { writing: {}, cards: {} };
  }

  /** Mengambil isi terbaru bila tab lain sudah menulis; dipanggil di awal setiap perubahan. */
  segarkan(): void {
    const baru = this.store.loadBerubah();
    if (!baru) return;
    this.data = baru;
    this.beritahu();
  }

  // MARK: Kartu hafalan

  /** Satu kartu menurut kuncinya (`idKata`). */
  kartu(id: string): Kartu | undefined { return this.data.cards[id]; }
  /** Apakah kata sudah disimpan. */
  tersimpan(id: string): boolean { return this.data.cards[id] !== undefined; }
  /** Semua kartu, yang terbaru disimpan di depan. */
  semuaKartu(): Kartu[] { return Object.values(this.data.cards).sort((a, b) => b.added - a.added); }

  /** Menyimpan kata, atau membuangnya bila sudah tersimpan. */
  toggleSave(kata: KataBaru): void {
    this.segarkan();
    const id = idKata(kata.word, kata.py);
    if (this.data.cards[id]) { this.remove(id); return; }
    const t = this.clock().getTime();
    const baru: Kartu = { word: kata.word, py: kata.py, meaning: kata.meaning, asal: kata.asal, box: 0, due: t, added: t, reviews: 0, lapses: 0 };
    this.ganti({ ...this.data, cards: { ...this.data.cards, [id]: baru } });
  }

  /** Membuang satu kartu. */
  remove(id: string): void {
    this.segarkan();
    const cards = { ...this.data.cards };
    delete cards[id];
    this.ganti({ ...this.data, cards });
  }

  /** Menjadwalkan ulang kartu sesuai penilaian. */
  review(id: string, nilai: Penilaian): void {
    this.segarkan();
    const lama = this.data.cards[id];
    if (!lama) return;
    const jadwal = jadwalBerikut(lama.box, nilai, this.clock().getTime());
    const baru: Kartu = { ...lama, ...jadwal, reviews: lama.reviews + 1, lapses: lama.lapses + (nilai === 'lupa' ? 1 : 0) };
    this.ganti({ ...this.data, cards: { ...this.data.cards, [id]: baru } });
  }

  // MARK: Menulis

  /** Catatan menulis satu aksara. */
  status(ch: string): CatatanTulis | undefined { return this.data.writing[ch]; }
  /** Dikuasai: pernah ditulis dari ingatan dengan paling banyak satu goresan meleset. */
  dikuasai(ch: string): boolean { return (this.data.writing[ch]?.bestRecall ?? 99) <= 1; }
  /** Banyaknya aksara dikuasai di antara yang ditampilkan. */
  jumlahDikuasai(aksara: readonly string[]): number { return aksara.filter((c) => this.dikuasai(c)).length; }

  /** Mencatat satu latihan yang selesai. */
  recordWriting(ch: string, mode: ModeTulis, salah: number): void {
    this.segarkan();
    const lama = this.data.writing[ch];
    const terbaik = mode === 'ingatan' ? Math.min(lama?.bestRecall ?? salah, salah) : lama?.bestRecall ?? null;
    this.ganti({ ...this.data, writing: { ...this.data.writing, [ch]: { practiced: (lama?.practiced ?? 0) + 1, bestRecall: terbaik, last: this.clock().toISOString() } } });
  }

  // MARK: Simpan dan pulihkan

  /** Menghapus semua kartu dan catatan menulis, termasuk salinan data rusak. */
  reset(): void {
    this.store.clearBackups();
    this.ganti({ writing: {}, cards: {} });
  }

  /** Salinan isi (untuk cadangan). */
  snapshot(): LibraryData { return structuredClone(this.data); }
  /** Mengganti seluruh isi (memulihkan cadangan). */
  replaceAll(data: LibraryCadangan): void {
    this.segarkan();
    // Cadangan lama tanpa kartu tidak menghapus kartu yang ada.
    this.ganti(structuredClone({ writing: data.writing, cards: data.cards ?? this.data.cards }));
  }

  /** Mendaftar pendengar perubahan. Mengembalikan fungsi berhenti. */
  subscribe(listener: () => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  private ganti(data: LibraryData): void {
    this.data = data;
    this.saveOk = this.store.save(data);
    this.beritahu();
  }

  private beritahu(): void {
    for (const l of [...this.listeners]) l();
  }
}
