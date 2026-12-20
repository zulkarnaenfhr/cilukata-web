// Kotak peringatan singkat yang dibacakan pembaca layar (mis. "perangkat belum punya suara Mandarin").
import type { ReactNode } from 'react';
import './peringatan.component.css';

/** Kotak peringatan; `info` memakai warna lembut. */
export function Peringatan({ info, children }: { info?: boolean; children: ReactNode }) {
  return <p className={`peringatan${info ? ' peringatan--info' : ''}`} role="status">{children}</p>;
}
