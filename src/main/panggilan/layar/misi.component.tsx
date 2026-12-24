// Misi panggilan: tiga target kecil yang menyalakan bintang, supaya tiap telepon punya tujuan.
import { pesan } from '@base/helper/message/id.message';

export type IdMisi = 'sapa' | 'pas' | 'tuntas';

/** Jawaban pas yang dibutuhkan untuk misi kedua. */
export const PAS_UNTUK_MISI = 3;

/** Sapaan yang dikenali, termasuk yang diketik dengan pinyin atau romaji. */
export const SAPAAN = /你好|您好|早上好|晚上好|n[iǐ]\s?h[aǎ]o|\b(hello|hi|hey|good (morning|afternoon|evening))\b|こんにちは|こんばんは|おはよう|もしもし|はじめまして|konnichiwa|konbanwa|hajimemashite|moshi\s?moshi|ohay(o|ou|ō)/i;

export type Misi = Readonly<Record<IdMisi, boolean>>;

const URUT: readonly IdMisi[] = ['sapa', 'pas', 'tuntas'];

export function DaftarMisi({ misi }: { misi: Misi }) {
  return (
    <ul className="misi" aria-label={pesan('misi.judul')}>
      {URUT.map((id) => (
        <li key={id} data-misi={id} data-tercapai={misi[id] ? 'ya' : 'tidak'}>
          <span className="misi__bintang" aria-hidden="true">{misi[id] ? '★' : '☆'}</span>
          {pesan(`misi.${id}`)}
          {misi[id] ? <span className="sr-saja">{pesan('misi.tercapai')}</span> : null}
        </li>
      ))}
    </ul>
  );
}

export const jumlahMisi = (misi: Misi): number => URUT.filter((id) => misi[id]).length;
