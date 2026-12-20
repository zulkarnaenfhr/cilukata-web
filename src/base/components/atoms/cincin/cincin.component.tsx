// Cincin target harian dengan huruf di tengah (中 untuk Mandarin, En untuk Inggris).
import './cincin.component.css';

/** Keliling lingkaran r=15 (untuk garis cincin). */
const KELILING = 2 * Math.PI * 15;

/** Cincin yang terisi sebesar `nilai` (0..1). Hiasan: disembunyikan dari pembaca layar. */
export function Cincin({ nilai, huruf }: { nilai: number; huruf: string }) {
  const isi = Math.min(1, Math.max(0, nilai));
  return (
    <span className="cincin">
      <svg viewBox="0 0 36 36" aria-hidden="true" focusable="false">
        <circle className="cincin__latar" cx="18" cy="18" r="15" fill="none" strokeWidth="4" />
        <circle
          className="cincin__isi" cx="18" cy="18" r="15" fill="none" strokeWidth="4" strokeLinecap="round"
          strokeDasharray={`${(isi * KELILING).toFixed(1)} ${KELILING.toFixed(1)}`}
        />
      </svg>
      <span className="cincin__huruf" aria-hidden="true">{huruf}</span>
    </span>
  );
}
