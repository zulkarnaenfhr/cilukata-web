// Bentuk data kamus Jepang di `public/data/kamus_ja.json` (dibuat `tools/bangun-kamus-ja.mjs`) dan tipe yang dipakai
// layar. Baris disimpan sebagai daftar (bukan objek) supaya berkasnya kecil; urutan kolomnya harus sama dengan skripnya.

/** Satu kata: [tulisan, kana, romaji, kanji, arti Indonesia, arti Inggris, anak (1 = boleh di Mode Anak, 0 = tidak)]. */
export type BarisKataJepang = [string, string, string, string, string, string, 0 | 1];

/** Isi berkas kamus Jepang. `format` naik bila bentuk baris berubah. */
export interface BerkasKamusJepang {
  format: 1;
  sumber: string;
  kata: BarisKataJepang[];
}

/** Satu kata di layar. `idn` kosong bila arti hanya dari JMdict, `en` kosong bila hanya dari pelajaran. */
export interface EntriKataJepang {
  /** Tulisan utama: kanji dengan kana, atau kana saja. */
  tulisan: string;
  /** Bacaan kana (hiragana atau katakana sesuai kata), tanpa spasi. */
  kana: string;
  /** Bacaan romaji (gaya Hepburn). */
  romaji: string;
  /** Kanji yang dipakai dalam tulisan, sekali tiap aksara. */
  kanji: string;
  /** Arti bahasa Indonesia dari pelajaran. */
  idn: string;
  /** Arti bahasa Inggris dari JMdict. */
  en: string;
  /** Boleh ditampilkan di Mode Anak. */
  anak: boolean;
}

/** Ubah satu baris berkas menjadi objek yang dipakai layar. */
export function bacaKataJepang(b: BarisKataJepang): EntriKataJepang {
  const [tulisan, kana, romaji, kanji, idn, en, anak] = b;
  return { tulisan, kana, romaji, kanji, idn, en, anak: anak === 1 };
}
