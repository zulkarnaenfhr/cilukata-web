// Satu kartu yang diulang: depan kata, balik pinyin dan arti, lalu penilaian diri (Lupa, Sulit, Ingat).
// Dipakai kartu hafalan dan ulangan kosakata. Pemakai memberi `key` baru tiap kartu supaya mulai tertutup lagi.
import { Tombol } from '@base/components/atoms';
import { TombolSuara } from '@base/components/molecules';
import type { SpeechPort } from '@base/entity/speech-port.model';
import { pesan } from '@base/helper/message/id.message';
import { adaAksara, adaKana } from '@base/helper/util/teks.util';
import type { Penilaian } from '@service/jadwal.service';
import { useEffect, useRef, useState } from 'react';
import './kartu-ulang.component.css';

/** Pilihan kartu ulang. */
export interface PropsKartuUlang {
  /** Kartu yang masih antre, termasuk yang ini. */
  sisa: number;
  kata: string;
  py: string;
  arti: string;
  speech: SpeechPort;
  /** Tombol suara sudah ada di sisi depan (ulangan kosakata). */
  suaraDepan?: boolean;
  onNilai: (nilai: Penilaian) => void;
}

/** Kartu ulang. */
export function KartuUlang({ sisa, kata, py, arti, speech, suaraDepan, onNilai }: PropsKartuUlang) {
  const [terbuka, setTerbuka] = useState(false);
  const depan = useRef<HTMLParagraphElement>(null);
  const jawaban = useRef<HTMLDivElement>(null);
  const hanzi = adaAksara(kata);
  const bahasa = adaKana(kata) || adaKana(py) ? 'ja-JP' : hanzi ? 'zh-CN' : 'en-US';
  const suara = <TombolSuara speech={speech} teks={kata} ukuran={56} bahasa={bahasa} />;

  // Kartu baru: fokus ke katanya; sesudah dibuka: ke jawabannya.
  useEffect(() => { (terbuka ? jawaban.current : depan.current)?.focus({ preventScroll: true }); }, [terbuka]);

  return (
    <div className="ulang">
      <p className="ulang__sisa">{pesan('ulang.sisa', { n: sisa })}</p>
      <p ref={depan} className={`ulang__kata${hanzi ? ' hanzi' : ''}${[...kata].length > 3 ? ' ulang__kata--panjang' : ''}`} lang={bahasa} tabIndex={-1}>{kata}</p>
      {suaraDepan ? suara : null}
      {terbuka ? (
        <div ref={jawaban} className="ulang__jawaban" tabIndex={-1}>
          <p className="ulang__py">{py}</p>
          <p className="ulang__arti">{arti}</p>
          {suaraDepan ? null : suara}
        </div>
      ) : null}
      <div className="ulang__tombol">
        {terbuka ? (
          <>
            <Tombol gaya="berbahaya" onKlik={() => onNilai('lupa')}>{pesan('ulang.lupa')}</Tombol>
            <Tombol gaya="kedua" onKlik={() => onNilai('sulit')}>{pesan('ulang.sulit')}</Tombol>
            <Tombol onKlik={() => onNilai('ingat')}>{pesan('ulang.ingat')}</Tombol>
          </>
        ) : (
          <Tombol onKlik={() => { setTerbuka(true); speech.speak(kata, { bahasa }); }}>{pesan('ulang.tampilkan')}</Tombol>
        )}
      </div>
    </div>
  );
}
