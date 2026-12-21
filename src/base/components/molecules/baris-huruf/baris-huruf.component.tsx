// Satu baris aksara penyusun sebuah kata: aksara, pinyin, arti, jumlah goresan, dan radikal. Tautan ke detail aksara.
import { Ikon } from '@base/components/atoms';
import type { InfoHuruf } from '@base/entity/kamus.model';
import { pesan } from '@base/helper/message/id.message';
import { alamatHuruf } from '@base/helper/util/alamat-kamus.util';
import './baris-huruf.component.css';

/** Baris aksara. */
export function BarisHuruf({ info }: { info: InfoHuruf }) {
  return (
    <a className="baris-huruf" href={`#${alamatHuruf(info.ch)}`}>
      <span className="baris-huruf__kotak hanzi" lang="zh-CN">{info.ch}</span>
      <span className="baris-huruf__teks">
        <span className="baris-huruf__py">{info.py}</span>
        <span className="baris-huruf__arti">{info.def}</span>
        <span className="baris-huruf__goresan">{pesan('kamus.goresanRadikal', { n: info.strokeCount, radikal: info.radical ?? '-' })}</span>
      </span>
      <Ikon nama="lompat" ukuran={14} />
    </a>
  );
}
