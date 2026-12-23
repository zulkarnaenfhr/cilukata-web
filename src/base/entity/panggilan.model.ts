// Tipe data Video Call: isi `panggilan.json` (hasil `tools/ekstrak-panggilan.mjs` dari kode Swift iOS),
// cerita panjang `cerita_vc.json`, topik, dan satu giliran bicara tokoh.
// Kalimat bahasa Inggris memakai kolom yang sama: `hz` berisi teks Inggris dan `py` kosong (sama dengan iOS).
import type { AppLanguage } from './app-language.model';
import type { DialogLine } from './course.model';

/** Satu kalimat: teks yang dipelajari, pinyin, dan arti Indonesia. */
export interface Kalimat {
  hz: string;
  py: string;
  id: string;
}

/** Tokoh yang bisa ditelepon. */
export interface Tokoh {
  id: string;
  nama: string;
  hz: string;
  /** Keterangan singkat, mis. "Teman sekelas · Shanghai". */
  peran: string;
  /** Warna gambar tokoh (bagian dari data, bukan tema). */
  warna: string;
  kulit: string;
  rambut: string;
  baju: string;
  rambutPanjang: boolean;
  kacamata: boolean;
  panda: boolean;
  /** Jenis suara rekaman: wanita atau pria. */
  suara: 'w' | 'p';
}

/** Satu giliran bicara tokoh. */
export interface Giliran extends Kalimat {
  /** Koreksi untuk jawaban sebelumnya (bahasa Indonesia, markdown sederhana). Kosong bila tidak ada. */
  koreksi: string;
  /** Petunjuk untuk pelajar, mis. "Katakan: Halo!". */
  tugas?: string;
  /** Contoh jawaban. */
  saran: Kalimat[];
  /** Panggilan selesai setelah kalimat ini. */
  tamat: boolean;
  /** Cerita panjang: kalimat penutup satu babak. */
  akhirBabak: boolean;
  /** Topik bercerita: cerita yang sudah disampaikan pelajar. */
  rangkuman: string[];
}

/** Lawan bicara tanpa AI: mulai, lalu balas tiap ucapan pelajar. Semuanya di perangkat, tanpa server. */
export interface MesinPercakapan {
  /** Macam mesin, untuk label di layar panggilan. */
  readonly jenis: 'skenario' | 'obrolan' | 'bercerita';
  mulai(): Giliran;
  balas(teks: string): Giliran;
}

/** Topik panggilan (unit materi, obrolan bebas, atau latihan bercerita). */
export interface Topik {
  id: string;
  judul: string;
  keterangan: string;
  /** Unit materi asal topik; null untuk obrolan bebas dan bercerita. */
  unitId: string | null;
  /** Percakapan unit; kosong berarti memakai naskah obrolan bebas. */
  percakapan: DialogLine[][];
}

/** Id topik obrolan bebas. */
export const TOPIK_BEBAS = 'free';

/** Jumlah babak cerita panjang. */
export const JUMLAH_BABAK = 5;

/** Penanda pembicara pelajar di naskah cerita panjang. */
export const PEMBICARA_PELAJAR = 'pelajar';

/** Cerita panjang: lima babak. */
export interface CeritaPanjang {
  judul: string;
  babak: { judul: string; baris: DialogLine[] }[];
}

/** Semua cerita panjang menurut id topik. */
export type DaftarCerita = Record<string, CeritaPanjang>;

/** Aturan kata kunci obrolan bebas. */
export interface AturanKata {
  kata: string[];
  baris?: Kalimat;
  /** Nama kolom data diri tokoh yang dijadikan jawaban. */
  milik?: string;
}

/** Satu pertanyaan obrolan bebas. */
export interface PertanyaanObrolan {
  kunci: string;
  tanya: Kalimat;
  balasan: Kalimat[];
  reaksi: Kalimat;
  milik: string;
}

/** Data obrolan bebas berpola (Mandarin). */
export interface DataObrolan {
  salam: Kalimat;
  pamit: Kalimat;
  tidakTahu: Kalimat;
  awalanUlang: Kalimat;
  pertanyaan: PertanyaanObrolan[];
  fakta: Record<string, Record<string, Kalimat>>;
  aturanReaksi: AturanKata[];
  aturanJawaban: AturanKata[];
}

/** Kalimat penggerak naskah per bahasa. */
export interface DataSkenario {
  giliran: Kalimat;
  ulangi: Kalimat;
  pamit: Kalimat;
  bebas: DialogLine[];
}

/** Satu langkah latihan bercerita. */
export interface LangkahCerita {
  tanya: Kalimat;
  petunjuk: string;
  contoh: Kalimat;
  lain: Kalimat;
  tanggapan: Kalimat;
  /** Cerita masa lampau: beri tips bentuk lampau. */
  lampau: boolean;
}

/** Topik bercerita (bahasa Inggris). Langkah terakhir adalah cerita ulang. */
export interface CeritaInggris {
  id: string;
  judul: string;
  kemampuan: string;
  pembuka: Kalimat;
  penutup: Kalimat;
  langkah: LangkahCerita[];
}

/** Daftar kata penilai cerita bahasa Inggris. */
export interface DataPelatih {
  lampauTakBeraturan: Record<string, string>;
  sudahLampau: string[];
  bukanLampau: string[];
  bolehDasar: string[];
  penghubung: string[];
  minKata: number;
  minKataUlang: number;
}

/** Topik Video Call bahasa Jepang (`panggilan_ja.json`): satu percakapan pendek per topik, dinilai dari bunyi. */
export interface TopikJepangBerkas {
  id: string;
  judul: string;
  keterangan: string;
  /** Unit materi asal topik (untuk membuka topik berikutnya lewat kemajuan pelajaran). */
  unitId: string;
  /** Satu percakapan: giliran tokoh dan pelajar bergantian. Kanji memakai furigana `漢字[かな]`. */
  percakapan: DialogLine[];
}

/** Isi `panggilan_ja.json`: tokoh, kalimat penggerak, kata minta ulang, dan topik. */
export interface DataJepang {
  versi: number;
  tokoh: Tokoh[];
  skenario: DataSkenario;
  mintaUlang: string[];
  topik: TopikJepangBerkas[];
}

/** Isi `panggilan.json` dan `panggilan_ja.json` setelah digabung. Kolom `adegan` disimpan sebagai data; di iOS hanya dipakai mesin AI. */
export interface DataPanggilan {
  versi: number;
  /** Tokoh per bahasa; Jepang dari `panggilan_ja.json`. */
  tokoh: Record<AppLanguage, Tokoh[]>;
  /** Nama tokoh di naskah materi -> pinyin dan nama Latinnya. */
  nama: Record<string, { py: string; id: string }>;
  skenario: Record<AppLanguage, DataSkenario>;
  obrolan: DataObrolan;
  ceritaInggris: CeritaInggris[];
  pelatih: DataPelatih;
  mintaUlang: { zh: string[]; en: string[]; ja: string[] };
  /** Nama yang salah didengar tokoh di cerita panjang: utama, lalu cadangan bila sama dengan nama pelajar. */
  salahDengar: Kalimat[];
  /** Kalimat tokoh latihan bercerita saat jawaban terlalu singkat atau minta diulang. */
  bercerita: { mintaLagi: Kalimat; awalanUlang: Kalimat };
  /** Topik Video Call Jepang, sudah dalam bentuk `Topik` (satu percakapan). */
  topikJepang: Topik[];
}

/** Bentuk `panggilan.json` (hasil ekstraksi iOS), sebelum bagian Jepang ditambahkan. */
type DataDasar = Omit<DataPanggilan, 'tokoh' | 'skenario' | 'mintaUlang' | 'topikJepang'> & {
  tokoh: { mandarin: Tokoh[]; english: Tokoh[] };
  skenario: { mandarin: DataSkenario; english: DataSkenario };
  mintaUlang: { zh: string[]; en: string[] };
};

/** True bila objek biasa. */
function objek(x: unknown): x is Record<string, unknown> {
  return typeof x === 'object' && x !== null && !Array.isArray(x);
}

/** Memeriksa bentuk `panggilan_ja.json`. Galat bila rusak supaya layar tidak setengah jalan. */
export function periksaJepang(data: unknown): DataJepang {
  const rusak = (apa: string): never => { throw new Error(`Data panggilan Jepang tidak valid: ${apa}`); };
  if (!objek(data)) return rusak('bukan objek');
  if (data.versi !== 1) rusak('versi tidak dikenal');
  const d = data as unknown as DataJepang;
  if (!Array.isArray(d.tokoh) || d.tokoh.length === 0) rusak('tokoh kosong');
  if (!objek(d.skenario) || !['giliran', 'ulangi', 'pamit'].every((k) => objek(d.skenario[k as keyof DataSkenario]))) rusak('kalimat penggerak hilang');
  if (!Array.isArray(d.mintaUlang) || d.mintaUlang.length === 0) rusak('kata minta ulang kosong');
  if (!Array.isArray(d.topik) || d.topik.length === 0) rusak('topik kosong');
  for (const t of d.topik) {
    if (!objek(t) || typeof t.id !== 'string' || typeof t.judul !== 'string' || typeof t.unitId !== 'string' || !Array.isArray(t.percakapan) || t.percakapan.length === 0) {
      rusak(`topik rusak: ${objek(t) ? String(t.id) : '?'}`);
    }
  }
  return d;
}

/** Memeriksa bentuk `panggilan.json` dan `panggilan_ja.json`, lalu menggabungkannya menjadi satu `DataPanggilan`. */
export function periksaPanggilan(data: unknown, jepang: unknown): DataPanggilan {
  const rusak = (apa: string): never => { throw new Error(`Data panggilan tidak valid: ${apa}`); };
  if (!objek(data)) return rusak('bukan objek');
  if (data.versi !== 1) rusak('versi tidak dikenal');
  for (const k of ['tokoh', 'nama', 'skenario', 'obrolan', 'pelatih', 'mintaUlang', 'bercerita']) if (!objek(data[k])) rusak(`"${k}" hilang`);
  const d = data as unknown as DataDasar;
  if (!Array.isArray(d.tokoh.mandarin) || d.tokoh.mandarin.length === 0 || !Array.isArray(d.tokoh.english) || d.tokoh.english.length === 0) rusak('tokoh kosong');
  if (!Array.isArray(d.ceritaInggris)) rusak('cerita Inggris hilang');
  if (!Array.isArray(d.salahDengar) || d.salahDengar.length !== 2) rusak('nama salah dengar hilang');
  if (!Array.isArray(d.obrolan.pertanyaan) || d.obrolan.pertanyaan.length === 0) rusak('pertanyaan obrolan kosong');
  if (!Array.isArray(d.skenario.mandarin?.bebas) || !Array.isArray(d.skenario.english?.bebas)) rusak('naskah bebas hilang');
  const ja = periksaJepang(jepang);
  return {
    ...d,
    tokoh: { ...d.tokoh, japanese: ja.tokoh },
    skenario: { ...d.skenario, japanese: ja.skenario },
    mintaUlang: { ...d.mintaUlang, ja: ja.mintaUlang },
    topikJepang: ja.topik.map((t) => ({ id: t.id, judul: t.judul, keterangan: t.keterangan, unitId: t.unitId, percakapan: [t.percakapan] })),
  };
}

/** Memeriksa bentuk `cerita_vc.json`: tiap cerita 5 babak berisi baris. */
export function periksaCeritaPanjang(data: unknown): DaftarCerita {
  if (!objek(data)) throw new Error('Cerita panjang tidak valid: bukan objek');
  for (const [id, c] of Object.entries(data)) {
    const babak = objek(c) ? c.babak : undefined;
    if (!objek(c) || typeof c.judul !== 'string' || !Array.isArray(babak) || babak.length !== JUMLAH_BABAK
      || !babak.every((b) => objek(b) && typeof b.judul === 'string' && Array.isArray(b.baris) && b.baris.length > 0)) {
      throw new Error(`Cerita panjang tidak valid: "${id}"`);
    }
  }
  return data as DaftarCerita;
}
