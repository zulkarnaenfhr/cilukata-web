// Mode Anak untuk kamus Jepang. Kata disembunyikan bila ditandai tidak pantas di data (`anak` = 0, dari penanda JMdict),
// bila teksnya memuat pemicu daftar saring yang sudah ada (`teksTerlarang`, sama dengan saringan materi), atau bila
// arti Inggrisnya memuat kata dewasa dari daftar khusus kamus Jepang di bawah. Daftar khusus itu ada karena daftar
// saring yang ada hanya berbahasa Indonesia dan Mandarin; isinya perlu ditinjau pemilik sebelum diterbitkan.
import type { EntriKataJepang } from '@base/entity/kamus-jepang.model';
import { teksTerlarang } from './content-filter.service';

/** Arti Inggris dewasa yang disembunyikan di Mode Anak (kata utuh, tanpa membedakan huruf besar-kecil). */
const INGGRIS_DEWASA = /\b(sex\w*|nude|nudity|erotic\w*|porn\w*|genitals?|penis|vagina|nipples?|orgasm\w*|masturbat\w*|prostitut\w*|brothels?|obscene|lewd|horny|dildo|adult|buxom|voluptuous|pubic|excrement|feces)\b/i;
/** Tulisan atau bacaan kana dewasa yang tidak tertangkap daftar saring (pemicu kana di content-filter sudah ada). */
const KANA_DEWASA = /おっぱい|ちんちん|セックス|ヌード|エロ|セクシー|アダルト|ソープ|テレクラ|セクハラ/;

/** True bila kata boleh ditampilkan di Mode Anak. */
export function layakAnakJepang(e: EntriKataJepang): boolean {
  if (!e.anak) return false;
  if (KANA_DEWASA.test(e.tulisan) || KANA_DEWASA.test(e.kana)) return false;
  if (INGGRIS_DEWASA.test(e.en)) return false;
  return !teksTerlarang([e.tulisan, e.kana, e.romaji, e.idn, e.en].join(' · '));
}

/** Daftar kata yang boleh di Mode Anak, urutannya tetap. */
export function saringAnakJepang(daftar: readonly EntriKataJepang[]): EntriKataJepang[] {
  return daftar.filter(layakAnakJepang);
}
