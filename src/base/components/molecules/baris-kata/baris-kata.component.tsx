// Satu baris hasil kamus: Hanzi, bentuk tradisional, pinyin, arti Indonesia, dan arti Inggris. Berupa tautan ke detail.
import { Lencana } from '@base/components/atoms';
import { artiInggris, type EntriKamus } from '@base/entity/kamus.model';
import { pesan } from '@base/helper/message/id.message';
import { alamatKata } from '@base/helper/util/alamat-kamus.util';
import './baris-kata.component.css';

/** Baris kata. */
export function BarisKata({ entri }: { entri: EntriKamus }) {
  return (
    <a className="baris-kata" href={`#${alamatKata(entri)}`}>
      <span className="baris-kata__atas">
        <span className="baris-kata__simp hanzi" lang="zh-CN">{entri.simp}</span>
        {entri.trad !== entri.simp ? <span className="baris-kata__trad hanzi" lang="zh-TW">{entri.trad}</span> : null}
        <span className="baris-kata__py">{entri.py}</span>
        {entri.book ? <Lencana gaya="benar">{pesan('kamus.buku')}</Lencana> : null}
      </span>
      {entri.idn ? <span className="baris-kata__idn">{entri.idn}</span> : null}
      {entri.en ? <span className="baris-kata__en">{artiInggris(entri).join('; ')}</span> : null}
    </a>
  );
}
