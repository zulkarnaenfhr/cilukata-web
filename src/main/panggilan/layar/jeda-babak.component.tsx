// Jeda antar-babak cerita panjang: kalimat penutup babak, judul babak berikutnya, lalu Lanjut atau Berhenti dulu.
import { TeksMarkdown, Tombol } from '@base/components/atoms';
import { pesan } from '@base/helper/message/id.message';
import { useEffect, useRef, type ReactNode } from 'react';

/** Pilihan jeda babak. */
export interface PropsJedaBabak {
  /** Babak yang baru selesai. */
  babak: number;
  judulBerikut: string;
  koreksi: string;
  /** Kartu kalimat penutup babak. */
  children: ReactNode;
  onLanjut: () => void;
  onBerhenti: () => void;
}

/** Layar jeda. */
export function JedaBabak({ babak, judulBerikut, koreksi, children, onLanjut, onBerhenti }: PropsJedaBabak) {
  const judul = useRef<HTMLHeadingElement>(null);
  // Fokus ke judul supaya pembaca layar membacakan bahwa babaknya selesai.
  useEffect(() => { judul.current?.focus({ preventScroll: true }); }, []);
  return (
    <div className="jeda">
      <h1 ref={judul} className="judul judul--besar" tabIndex={-1}>{pesan('panggilan.babakSelesai', { n: babak })}</h1>
      {koreksi ? <p className="telepon__koreksi" role="status"><TeksMarkdown teks={koreksi} /></p> : null}
      {children}
      <p className="jeda__berikut">{pesan('panggilan.berikutnya', { n: babak + 1 })}</p>
      <p className="judul">{judulBerikut}</p>
      <Tombol onKlik={onLanjut}>{pesan('panggilan.lanjut')}</Tombol>
      <Tombol gaya="kedua" onKlik={onBerhenti}>{pesan('panggilan.berhenti')}</Tombol>
    </div>
  );
}
