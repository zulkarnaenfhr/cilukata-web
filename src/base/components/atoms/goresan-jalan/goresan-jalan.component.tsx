// Satu goresan yang "digambar" berjalan: bentuk goresan dibuka mengikuti garis tengahnya lewat topeng SVG.
// Dipakai di dalam `KisiHanzi` (koordinat 1024 y ke bawah) oleh animasi urutan goresan dan petunjuk menulis.
import { TRANSFORM_GORESAN, type Titik } from '@base/entity/kamus.model';
import { lamaGoresan, pathGaris } from '@base/helper/util/goresan.util';
import { useId } from 'react';
import './goresan-jalan.component.css';

/** Goresan berjalan. Untuk memutar ulang, beri `key` baru. */
export function GoresanJalan({ outline, median }: { outline: string; median: readonly Titik[] }) {
  const id = 'topeng' + useId().replace(/[^a-zA-Z0-9]/g, '');
  return (
    <g>
      <mask id={id} maskUnits="userSpaceOnUse" x="-128" y="-128" width="1280" height="1280">
        <path className="goresan__topeng" d={pathGaris(median)} pathLength={1} style={{ animationDuration: `${lamaGoresan(median)}s` }} />
      </mask>
      <g mask={`url(#${id})`}>
        <path className="goresan goresan--aktif" d={outline} transform={TRANSFORM_GORESAN} />
      </g>
    </g>
  );
}
