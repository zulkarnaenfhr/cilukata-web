// Tombol kecil "Lagi tidak bisa dengar/bicara" di bilah bawah pelajaran.
import { Ikon } from '@base/components/atoms';
import './tombol-lewati.component.css';

/** Tombol lewati dengan ikon di depan teks. */
export function TombolLewati({ teks, ikon, onKlik }: { teks: string; ikon: string; onKlik: () => void }) {
  return (
    <button type="button" className="lewati" onClick={onKlik}>
      <Ikon nama={ikon} ukuran={18} />
      {teks}
    </button>
  );
}
