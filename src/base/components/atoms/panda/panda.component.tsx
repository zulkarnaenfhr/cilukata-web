// Maskot Xiongxiong (熊熊), panda dengan headphone oranye, digambar sebagai SVG kecil.
// Bentuk dan perbandingannya mengikuti `PandaView` di iOS (tanpa berkedip). Hanya hiasan.
import { WARNA } from '@base/helper/constants/tema.constants';
import './panda.component.css';

/** Suasana hati panda. */
export type SuasanaPanda = 'biasa' | 'berpikir' | 'senang' | 'kaget';

const GELAP = '#2F2F35';
const PIPI = '#FF9EB5';
const MERAH = '#E5484D';

/** Mulut menurut suasana. */
function mulut(s: SuasanaPanda): string {
  switch (s) {
    case 'kaget': return `<ellipse cx="50" cy="76.5" rx="3.3" ry="4" fill="${GELAP}"/>`;
    case 'senang': return `<ellipse cx="50" cy="74.5" rx="6.5" ry="5" fill="${MERAH}"/>`;
    case 'berpikir': return `<rect x="48" y="73.5" width="10" height="2.5" rx="1.2" fill="${GELAP}" transform="rotate(-8 53 74.7)"/>`;
    default: return `<path d="M45 74 Q 52 79 59 73" fill="none" stroke="${GELAP}" stroke-width="2.5" stroke-linecap="round"/>`;
  }
}

/** Satu mata. */
function mata(x: number, s: SuasanaPanda): string {
  if (s === 'senang') return `<path d="M${x - 4.5} 55.5 Q ${x} 49.5 ${x + 4.5} 55.5" fill="none" stroke="#fff" stroke-width="2.5" stroke-linecap="round"/>`;
  const lirik = s === 'berpikir' ? 'cx="' + (x + 1.2) + '" cy="52.7"' : 'cx="' + (x + 1.8) + '" cy="54.9"';
  return `<circle cx="${x}" cy="54.5" r="${s === 'kaget' ? 6 : 4.75}" fill="#fff"/><circle ${lirik} r="2.75" fill="#000"/>`;
}

/** Isi SVG panda. */
function gambar(s: SuasanaPanda): string {
  const bersorak = s === 'senang';
  return [
    `<ellipse cx="50" cy="93.5" rx="39" ry="31" fill="${GELAP}"/>`,
    '<ellipse cx="50" cy="95.5" rx="25" ry="21" fill="#fff"/>',
    // lengan: terangkat saat senang
    `<rect x="${14 - 9}" y="${(bersorak ? 62.5 : 89.5) - 18}" width="18" height="36" rx="9" fill="${GELAP}" transform="rotate(${bersorak ? -150 : 25} 14 ${bersorak ? 62.5 : 89.5})"/>`,
    `<rect x="${86 - 9}" y="${(bersorak ? 62.5 : 89.5) - 18}" width="18" height="36" rx="9" fill="${GELAP}" transform="rotate(${bersorak ? 150 : -25} 86 ${bersorak ? 62.5 : 89.5})"/>`,
    `<circle cx="20" cy="27.5" r="14" fill="${GELAP}"/><circle cx="80" cy="27.5" r="14" fill="${GELAP}"/>`,
    '<ellipse cx="50" cy="57.5" rx="41" ry="35" fill="#fff" stroke="rgba(0,0,0,.08)" stroke-width="1.5"/>',
    // headphone
    `<path d="M7.5 57.5 A42.5 41 0 0 1 92.5 57.5" fill="none" stroke="${WARNA.headphone}" stroke-width="6.5" stroke-linecap="round"/>`,
    `<rect x="0.5" y="46.5" width="13" height="28" rx="6" fill="${WARNA.headphone}"/><rect x="86.5" y="46.5" width="13" height="28" rx="6" fill="${WARNA.headphone}"/>`,
    // bercak mata, mata, pipi, hidung, mulut
    `<ellipse cx="35" cy="55.5" rx="10" ry="12.5" fill="${GELAP}" transform="rotate(25 35 55.5)"/>`,
    `<ellipse cx="65" cy="55.5" rx="10" ry="12.5" fill="${GELAP}" transform="rotate(-25 65 55.5)"/>`,
    mata(36, s), mata(64, s),
    `<circle cx="26" cy="70.5" r="5" fill="${PIPI}" opacity=".7"/><circle cx="74" cy="70.5" r="5" fill="${PIPI}" opacity=".7"/>`,
    `<ellipse cx="50" cy="67.5" rx="5" ry="3.3" fill="${GELAP}"/>`,
    mulut(s),
  ].join('');
}

/** Pilihan panda. */
export interface PropsPanda {
  /** Lebar dalam px. */
  ukuran?: number;
  suasana?: SuasanaPanda;
}

/** Panda berukuran `ukuran` px (lebar). Disembunyikan dari pembaca layar. */
export function Panda({ ukuran = 80, suasana = 'biasa' }: PropsPanda) {
  // Isi SVG dibuat dari angka dan warna tetap di berkas ini, bukan dari materi, jadi aman sebagai HTML.
  return (
    <span className="panda" aria-hidden="true">
      <svg
        viewBox="0 0 100 115" width={ukuran} height={Math.round(ukuran * 1.15)} focusable="false"
        dangerouslySetInnerHTML={{ __html: gambar(suasana) }}
      />
    </span>
  );
}
