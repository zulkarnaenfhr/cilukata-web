// Panel benar/salah di bawah layar pelajaran. Padanan `FeedbackPanel` di iOS.
import { Ikon, Panda, SrSaja, TeksMarkdown, Tombol } from '@base/components/atoms';
import { daftarPujian, judulUmpan, pesan } from '@base/helper/message/id.message';
import { adaAksara } from '@base/helper/util/teks.util';
import { useState } from 'react';
import './panel-umpan.component.css';

/** Bahan panel umpan balik. */
export interface PropsPanelUmpan {
  benar: boolean;
  /** Soal ini akan muncul sekali lagi di akhir pelajaran. */
  akanUlang: boolean;
  /** Teks jawaban benar. */
  jawaban: string;
  penjelasan?: string;
  /** Bilangan acak 0..1 untuk memilih pujian (dipakai sekali saat panel muncul). */
  acak: () => number;
  onLanjut: () => void;
}

/** Panel umpan balik. Judulnya (`data-fokus`) menerima fokus agar pembaca layar langsung membacakan hasilnya. */
export function PanelUmpan({ benar, akanUlang, jawaban, penjelasan, acak, onLanjut }: PropsPanelUmpan) {
  // Pujian dipilih sekali saat panel muncul; gambar ulang tidak boleh mengganti kalimatnya.
  // Yang disimpan nomornya, bukan kalimatnya, supaya pujian ikut bahasa tampilan.
  const [nomor] = useState(() => Math.floor(acak() * daftarPujian().length) % daftarPujian().length);
  const pujian = daftarPujian()[nomor]!;
  return (
    <section className={`umpan umpan--${benar ? 'benar' : 'salah'}`} aria-label={pesan(benar ? 'umpan.benar' : 'umpan.salah')}>
      <div className="umpan__baris">
        <span className="umpan__tanda" aria-hidden="true"><Ikon nama={benar ? 'periksa' : 'silang'} ukuran={20} /></span>
        <h2 className="umpan__judul" tabIndex={-1} data-fokus>
          <SrSaja>{pesan(benar ? 'umpan.benarSr' : 'umpan.salahSr')}</SrSaja>{judulUmpan(benar, akanUlang, pujian)}
        </h2>
        <Panda ukuran={52} suasana={benar ? 'senang' : 'berpikir'} />
      </div>
      {!benar && jawaban ? (
        <div className="umpan__jawaban"><strong>{pesan('umpan.jawabanBenar')}</strong>{' '}<span className={adaAksara(jawaban) ? 'hanzi' : ''}>{jawaban}</span></div>
      ) : null}
      {penjelasan ? <p className="teks-isi"><TeksMarkdown teks={penjelasan} /></p> : null}
      <Tombol onKlik={onLanjut}>{pesan('pelajaran.lanjut')}</Tombol>
    </section>
  );
}
