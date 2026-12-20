// Satu gelembung percakapan bergaya chat: avatar berhuruf pertama nama, nama, Hanzi, pinyin, dan arti.
// Mengetuk gelembung membacakan barisnya.
import { pesan } from '@base/helper/message/id.message';
import { gayaVar } from '@base/helper/util/css.util';
import './gelembung-percakapan.component.css';

/** Pilihan gelembung. */
export interface PropsGelembung {
  nama: string;
  hz: string;
  py?: string;
  /** Arti dalam bahasa Indonesia. */
  arti?: string;
  /** Tokoh utama di kanan. */
  kanan: boolean;
  /** Warna avatar (kode heksa dari tema). */
  warna: string;
  tampilPinyin: boolean;
  tampilArti: boolean;
  onKlik: () => void;
}

/** Gelembung percakapan. */
export function GelembungPercakapan({ nama, hz, py, arti, kanan, warna, tampilPinyin, tampilArti, onKlik }: PropsGelembung) {
  return (
    <li className={`gelembung-baris${kanan ? ' gelembung-baris--kanan' : ''}`} style={gayaVar({ '--warna-avatar': warna })}>
      <span className="avatar" aria-hidden="true">{[...nama][0] ?? ''}</span>
      <button type="button" className={`gelembung${kanan ? ' gelembung--kanan' : ''}`} aria-label={pesan('dialog.gelembung', { nama, teks: hz })} onClick={onKlik}>
        <span className="gelembung__nama">{nama}</span>
        <span className="gelembung__hz hanzi">{hz}</span>
        {tampilPinyin && py ? <span className="gelembung__py">{py}</span> : null}
        {tampilArti && arti ? <span className="gelembung__id">{arti}</span> : null}
      </button>
    </li>
  );
}
