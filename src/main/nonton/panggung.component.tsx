// Panggung anime: latar dan tokoh dari lembar gambar `public/anime/`, kamera mendekat ke yang bicara.
// Satu lembar tokoh berisi 4 kolom (diam, kedip, mulut setengah, mulut penuh) x 8 baris raut (urutan `RAUT`).
import { pesan } from '@base/helper/message/id.message';
import { useEffect, useState } from 'react';
import { gambarLatar, namaTokoh, RAUT, type Raut } from './nonton.data';

const TINGGI = 320;

/** Posisi x tiap tokoh di dunia selebar 390. */
const posisi = (i: number, n: number): number => 195 + (i - (n - 1) / 2) * (n > 3 ? 112 : 124);

export interface PropsPanggung {
  latar: string;
  pemeran: string[];
  /** Tokoh yang sedang bicara; null untuk gambar lebar. */
  bicara?: string | null;
  raut?: Raut;
  /** Mulut bergerak (suara sedang berbunyi). */
  bersuara?: boolean;
}

export function Panggung({ latar, pemeran, bicara = null, raut = 'biasa', bersuara = false }: PropsPanggung) {
  const [detak, setDetak] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setDetak((d) => d + 1), 110);
    return () => clearInterval(id);
  }, []);
  const n = pemeran.length;
  const lebar = n >= 5 ? 0.66 : n === 4 ? 0.8 : 1;
  const i = bicara ? pemeran.indexOf(bicara) : -1;
  const cx = i >= 0 ? posisi(i, n) : 195;
  const zoom = i >= 0 ? 1.5 : lebar;
  const bz = 1.06 + Math.max(0, zoom - 1) * 0.28;
  const geser = Math.max(-28, Math.min(28, (195 - cx) * 0.22));
  const label = bicara ? pesan('nonton.bicara', { nama: namaTokoh(bicara) }) : pesan('nonton.gambar');
  return (
    <svg className="panggung" viewBox={`0 0 390 ${TINGGI}`} preserveAspectRatio="xMidYMid slice" role="img" aria-label={label}>
      <g className="panggung__kamera" style={{ transform: `translate(${195 + geser}px, ${(TINGGI - 520) / 2 - 12 * (bz - 1)}px) scale(${bz}) translate(-195px, -10px)` }}>
        <image href={gambarLatar(latar)} width="390" height="520" />
      </g>
      <g className="panggung__kamera" style={{ transform: `translate(195px, ${TINGGI}px) scale(${zoom}) translate(${-cx}px, 0)` }}>
        {[...pemeran.filter((c) => c !== bicara), ...pemeran.filter((c) => c === bicara)].map((c) => {
          const aktif = c === bicara;
          const baris = aktif ? Math.max(0, RAUT.indexOf(raut)) : 0;
          // Mulut bergerak saat bicara; tokoh lain sesekali berkedip (waktunya digeser supaya tidak serempak).
          const kolom = aktif && bersuara ? [0, 2, 3, 2][detak % 4]! : (detak + pemeran.indexOf(c) * 11) % 32 === 0 ? 1 : 0;
          return (
            <svg key={c} className={`panggung__tokoh${bicara && !aktif ? ' panggung__tokoh--redup' : ''}`}
              x={posisi(pemeran.indexOf(c), n) - 82} y={c === 'mochi' ? -221.4 : -193.5} width="164" height="229.6" viewBox={`${kolom * 200} ${baris * 280} 200 280`}>
              <image href={`anime/tokoh-${c}.avif`} width="800" height="2240" />
            </svg>
          );
        })}
      </g>
    </svg>
  );
}
