// Animasi urutan goresan satu aksara (padanan `StrokeAnimationView` di iOS): goresan yang sudah lewat berwarna tinta,
// yang belum berupa bayangan, dan yang sedang digambar muncul mengikuti garis tengahnya.
import { Ikon, KisiHanzi } from '@base/components/atoms';
import { TRANSFORM_GORESAN, type DataGoresan } from '@base/entity/kamus.model';
import { pesan } from '@base/helper/message/id.message';
import { lamaGoresan, pathGaris } from '@base/helper/util/goresan.util';
import { useEffect, useId, useState } from 'react';
import './animasi-goresan.component.css';

/** Jeda antar goresan (md). */
const JEDA = 130;

/** Pilihan animasi. */
export interface PropsAnimasiGoresan {
  ch: string;
  data: DataGoresan;
  /** Sisi kotak dalam px. */
  ukuran: number;
}

/** Animasi urutan goresan; diputar otomatis, bisa diputar ulang. */
export function AnimasiGoresan({ ch, data, ukuran }: PropsAnimasiGoresan) {
  const jumlah = data.outlines.length;
  /** Banyak goresan yang sudah selesai; sama dengan `jumlah` berarti animasi selesai. */
  const [selesai, setSelesai] = useState(0);
  const [putaran, setPutaran] = useState(0);
  const id = 'topeng' + useId().replace(/[^a-zA-Z0-9]/g, '');
  const lama = selesai < jumlah ? lamaGoresan(data.medians[selesai]!) : 0;

  useEffect(() => { setSelesai(0); }, [data]);
  useEffect(() => {
    if (selesai >= jumlah) return;
    const jadwal = window.setTimeout(() => setSelesai((n) => n + 1), lama * 1000 + JEDA);
    return () => window.clearTimeout(jadwal);
  }, [selesai, jumlah, lama, putaran]);

  return (
    <div className="animasi">
      <KisiHanzi ukuran={ukuran} label={pesan('goresan.gambar', { huruf: ch, n: jumlah })}>
        <g transform={TRANSFORM_GORESAN}>
          {data.outlines.map((d, i) => <path key={i} className={i < selesai ? 'goresan goresan--tinta' : 'goresan goresan--bayang'} d={d} />)}
        </g>
        {selesai < jumlah ? (
          <g key={`${putaran}-${selesai}`}>
            <mask id={id} maskUnits="userSpaceOnUse" x="-128" y="-128" width="1280" height="1280">
              <path className="goresan__topeng" d={pathGaris(data.medians[selesai]!)} pathLength={1} style={{ animationDuration: `${lama}s` }} />
            </mask>
            <g mask={`url(#${id})`}>
              <path className="goresan goresan--aktif" d={data.outlines[selesai]} transform={TRANSFORM_GORESAN} />
            </g>
          </g>
        ) : null}
      </KisiHanzi>
      <button type="button" className="animasi__putar" aria-label={pesan('goresan.putar')} onClick={() => { setSelesai(0); setPutaran((n) => n + 1); }}>
        <Ikon nama="main" ukuran={18} />
      </button>
    </div>
  );
}
