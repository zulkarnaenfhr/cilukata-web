// Latar tempat dan tokoh hewan "desa". Hanya hiasan, jadi disembunyikan dari pembaca layar.
import { LATAR, TINGGI_LATAR, TOKOH, TOKOH_BICARA } from './desa.data';
import type { ReactNode } from 'react';
import './desa.component.css';

export type NamaTokoh = keyof typeof TOKOH;
export type NamaLatar = keyof typeof LATAR;

/** Latar selebar wadahnya; bagian bawah gambar selalu terlihat. */
export function LatarDesa({ tempat }: { tempat: NamaLatar }) {
  return <svg className="desa desa__latar" data-tempat={tempat} viewBox={`0 0 390 ${TINGGI_LATAR}`} preserveAspectRatio="xMidYMax slice" aria-hidden="true" focusable="false" dangerouslySetInnerHTML={{ __html: LATAR[tempat] }} />;
}

/** Satu tokoh setengah badan; `bicara` menggerakkan mulutnya. */
export function TokohDesa({ nama, ukuran, bicara = false, tunda = 0 }: { nama: NamaTokoh; ukuran: number; bicara?: boolean; tunda?: number }) {
  return (
    <svg className="desa desa__tokoh" width={Math.round((ukuran * 200) / 240)} height={ukuran} viewBox="0 -12 200 252" style={{ animationDelay: `-${tunda}s` }}
      aria-hidden="true" focusable="false" dangerouslySetInnerHTML={{ __html: (bicara ? TOKOH_BICARA : TOKOH)[nama] }} />
  );
}

/** Panggung: latar tempat dengan tokoh berdiri di depannya. `reaksi` menggerakkan tokoh sesudah jawaban diperiksa. */
export function PanggungDesa({ tempat, kelas, reaksi, children }: { tempat: NamaLatar; kelas?: string; reaksi?: 'senang' | 'bingung'; children: ReactNode }) {
  return (
    <div className={`panggung-desa${kelas ? ` ${kelas}` : ''}`} data-reaksi={reaksi} aria-hidden="true">
      <LatarDesa tempat={tempat} />
      <div className="panggung-desa__warga">{children}</div>
    </div>
  );
}
