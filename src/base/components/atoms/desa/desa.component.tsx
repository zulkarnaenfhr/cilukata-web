// Latar tempat dan tokoh hewan "desa". Hanya hiasan, jadi disembunyikan dari pembaca layar.
import { WARNA_FOTO } from '@base/helper/constants/tema.constants';
import { gayaVar } from '@base/helper/util/css.util';
import { LATAR, TINGGI_LATAR, TOKOH, TOKOH_BICARA } from './desa.data';
import type { ReactNode } from 'react';
import './desa.component.css';

export type NamaTokoh = keyof typeof TOKOH;
export type NamaLatar = Exclude<keyof typeof LATAR, `${string}-${string}`>;

/** Latar selebar wadahnya; bagian bawah gambar selalu terlihat. */
export function LatarDesa({ tempat, tinggi }: { tempat: NamaLatar; tinggi?: number }) {
  const khusus = (LATAR as Readonly<Record<string, string>>)[`${tempat}-${tinggi}`];
  return <svg className="desa desa__latar" data-tempat={tempat} viewBox={`0 0 390 ${khusus ? tinggi : TINGGI_LATAR}`} preserveAspectRatio="xMidYMax slice" aria-hidden="true" focusable="false" dangerouslySetInnerHTML={{ __html: khusus ?? LATAR[tempat] }} />;
}

/** Satu tokoh setengah badan; `bicara` menggerakkan mulutnya. */
export function TokohDesa({ nama, ukuran, bicara = false, tunda = 0 }: { nama: NamaTokoh; ukuran: number; bicara?: boolean; tunda?: number }) {
  return (
    <svg className="desa desa__tokoh" width={Math.round((ukuran * 200) / 240)} height={ukuran} viewBox="0 -12 200 252" style={{ animationDelay: `-${tunda}s` }}
      aria-hidden="true" focusable="false" dangerouslySetInnerHTML={{ __html: (bicara ? TOKOH_BICARA : TOKOH)[nama] }} />
  );
}

/** Potret kecil hewan di kotak berwarna, dipakai di baris menu dan daftar teman. */
export function FotoHewan({ nama, ukuran = 48 }: { nama: NamaTokoh; ukuran?: number }) {
  return (
    <span className="foto" aria-hidden="true" style={{ width: ukuran, height: ukuran, background: WARNA_FOTO[nama] }}>
      <TokohDesa nama={nama} ukuran={Math.round(ukuran * 1.12)} />
    </span>
  );
}

/** Panggung: latar tempat dengan tokoh berdiri di depannya. `reaksi` menggerakkan tokoh sesudah jawaban diperiksa. */
export function PanggungDesa({ tempat, tinggi, kelas, reaksi, children }: { tempat: NamaLatar; tinggi?: number; kelas?: string; reaksi?: 'senang' | 'bingung'; children: ReactNode }) {
  return (
    <div className={`panggung-desa${kelas ? ` ${kelas}` : ''}${tinggi ? ' panggung-desa--setinggi' : ''}`} data-reaksi={reaksi} data-tempat={tempat} aria-hidden="true" style={tinggi ? gayaVar({ '--tinggi': `${tinggi}px` }) : undefined}>
      <LatarDesa tempat={tempat} tinggi={tinggi} />
      <div className="panggung-desa__warga">{children}</div>
    </div>
  );
}
