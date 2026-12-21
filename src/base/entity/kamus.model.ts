// Bentuk data kamus di `public/data/kamus/` (dibuat `tools/bangun-kamus.py` dari `hanzi.sqlite` repo iOS) dan tipe
// yang dipakai layar. Baris disimpan sebagai daftar (bukan objek) supaya berkasnya kecil; urutan kolomnya
// harus sama dengan yang ditulis skrip.

/**
 * Satu baris kata: [id, simp, trad, py, en, idn, cls, buku, anak?]
 * - `id` = urutan menurut seberapa umum kata itu (0 paling umum), jadi mengurutkan id sama dengan mengurutkan peringkat.
 * - `trad` kosong bila sama dengan `simp`; `idn` dan `cls` kosong bila tidak ada.
 * - `anak` (hanya bila berbeda di Mode Anak): 0 = kata disembunyikan, teks = arti Inggris pengganti.
 */
export type BarisKata = [number, string, string, string, string, string, string, 0 | 1, (0 | string)?];

/** Jalur berkas kamus relatif terhadap folder data. */
export const FOLDER_KAMUS = 'kamus/';
/** Daftar isi kamus: versi data dan batas tiap potongan. */
export interface IndeksKamus {
  /** Hash isi semua potongan; dipasang di alamat (`?v=`) supaya potongan lama dan baru tidak tercampur. */
  versi: string;
  jumlah: { kata: number; huruf: number; kalimat: number };
  /** Jumlah kata tiap berkas `baris/`. */
  barisPerBerkas: number;
  /** Pinyin polos pertama tiap berkas `py/`. */
  py: string[];
  /** Jumlah berkas `baris/`. */
  baris: number;
  /** Kata Inggris pertama tiap berkas `en/`. */
  en: string[];
  /** Aksara pertama tiap berkas `isi/` (kata yang memuat aksara). */
  isi: string[];
  /** Aksara pertama tiap berkas `huruf/` (keterangan dan goresan). */
  huruf: string[];
}

/** Aturan Mode Anak untuk satu aksara: 0 disembunyikan; objek mengganti arti (`d`) atau petunjuk asal (`e`). */
export type AturanHurufAnak = 0 | { d?: string; e?: string };

/** Satu aksara di `huruf/`: [py, arti, dekomposisi, radikal, jenis asal, petunjuk asal, bunyi, makna, jumlah, path SVG, median, anak?] */
export type BarisHuruf = [string, string, string, string, string, string, string, string, number, string[], string, AturanHurufAnak?];

/** Daftar semua aksara yang punya data goresan, dan yang disembunyikan di Mode Anak. */
export interface DaftarHuruf { huruf: string; anakTersembunyi: string }

/** Satu kalimat contoh: [id, hanzi, pinyin, arti Indonesia]. */
export type BarisKalimat = [number, string, string, string];

/** Satu entri kamus (padanan `DictEntry` di iOS). */
export interface EntriKamus {
  id: number;
  simp: string;
  trad: string;
  py: string;
  en: string;
  idn?: string;
  cls?: string;
  /** Kosakata buku modul. */
  book: boolean;
}

/** Keterangan satu aksara (padanan `HanziInfo`). */
export interface InfoHuruf {
  ch: string;
  py: string;
  def?: string;
  decomp?: string;
  radical?: string;
  etype?: string;
  ehint?: string;
  phonetic?: string;
  semantic?: string;
  strokeCount: number;
}

/** Titik di kotak 1024 x 1024 dengan sumbu y ke bawah (siap digambar). */
export interface Titik { x: number; y: number }

/** Data goresan satu aksara. */
export interface DataGoresan {
  /** Path SVG bentuk tiap goresan, dalam koordinat asli Make Me a Hanzi (y ke atas; lihat `TRANSFORM_GORESAN`). */
  outlines: string[];
  /** Garis tengah tiap goresan, sudah dalam koordinat y ke bawah. */
  medians: Titik[][];
}

/** Sisi kotak koordinat goresan. */
export const SISI_GORESAN = 1024;
/** Transformasi SVG dari koordinat asli Make Me a Hanzi ke kotak 1024 y ke bawah (y' = 900 - y). */
export const TRANSFORM_GORESAN = 'translate(0, 900) scale(1, -1)';

/** Contoh kalimat. */
export interface KalimatContoh { id: number; hz: string; py?: string; idn?: string }

/** Semua arti Inggris sebagai daftar. */
export function artiInggris(e: Pick<EntriKamus, 'en'>): string[] {
  return e.en.split('/').filter((d) => d !== '');
}

/** Arti singkat: bahasa Indonesia dari buku bila ada, selain itu dua arti Inggris pertama. */
export function artiSingkat(e: Pick<EntriKamus, 'en' | 'idn'>): string {
  return e.idn ?? artiInggris(e).slice(0, 2).join('; ');
}

/** Komponen penyusun aksara (tanpa simbol susunan ⿰⿱… dan tanda tanya), sama dengan iOS. */
export function komponenHuruf(info: Pick<InfoHuruf, 'decomp' | 'ch'>): string[] {
  return [...(info.decomp ?? '')].filter((s) => {
    const k = s.codePointAt(0)!;
    return !(k >= 0x2ff0 && k <= 0x2fff) && s !== '？' && s !== info.ch;
  });
}
