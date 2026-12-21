// Kartu teks ucapan tokoh: kalimat, pinyin, dan artinya. Dipakai di layar telepon, jeda babak, dan ringkasan.
import { TeksFurigana, TeksMarkdown } from '@base/components/atoms';
import type { Giliran } from '@base/entity/panggilan.model';
import type { ReactNode } from 'react';

/** Pilihan kartu ucapan. */
export interface PropsKartuUcapan {
  giliran: Giliran;
  /** Nama untuk pembaca layar, mis. "Ucapan Li Na". */
  label: string;
  /** Kode bahasa kalimat. */
  bahasa: string;
  tampilTeks: boolean;
  tampilPinyin: boolean;
  tampilArti: boolean;
  /** Tambahan di bawah teks (tombol putar ulang). */
  children?: ReactNode;
}

/** Kartu ucapan. */
export function KartuUcapan({ giliran, label, bahasa, tampilTeks, tampilPinyin, tampilArti, children }: PropsKartuUcapan) {
  return (
    <section className="telepon__kartu" aria-label={label} aria-live="polite">
      {tampilTeks ? <p className="telepon__hz hanzi" lang={bahasa}><TeksFurigana teks={giliran.hz} /></p> : null}
      {tampilTeks && tampilPinyin && giliran.py ? <p className="telepon__py">{giliran.py}</p> : null}
      {tampilArti && giliran.id ? <p className="telepon__id">{giliran.id}</p> : null}
      {giliran.tugas ? <p className="telepon__tugas"><TeksMarkdown teks={giliran.tugas} /></p> : null}
      {children}
    </section>
  );
}
