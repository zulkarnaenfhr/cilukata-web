// Satu kalimat contoh (Hanzi, pinyin, arti) yang dibacakan saat diketuk.
import { Ikon } from '@base/components/atoms';
import type { KalimatContoh } from '@base/entity/kamus.model';
import type { SpeechPort } from '@base/entity/speech-port.model';
import { pesan } from '@base/helper/message/id.message';
import './baris-kalimat.component.css';

/** Pilihan baris kalimat. */
export interface PropsBarisKalimat {
  kalimat: KalimatContoh;
  speech: SpeechPort;
  showPinyin: boolean;
}

/** Baris kalimat contoh. */
export function BarisKalimat({ kalimat, speech, showPinyin }: PropsBarisKalimat) {
  return (
    <button type="button" className="baris-kalimat" aria-label={pesan('kamus.putarKalimat', { kalimat: [kalimat.hz, kalimat.idn].filter(Boolean).join(', ') })} onClick={() => speech.speak(kalimat.hz)}>
      <Ikon nama="speaker" ukuran={18} />
      <span className="baris-kalimat__teks">
        <span className="baris-kalimat__hz hanzi" lang="zh-CN">{kalimat.hz}</span>
        {showPinyin && kalimat.py ? <span className="baris-kalimat__py">{kalimat.py}</span> : null}
        {kalimat.idn ? <span className="baris-kalimat__idn">{kalimat.idn}</span> : null}
      </span>
    </button>
  );
}
