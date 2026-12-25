// Layar hasil sesudah pelajaran selesai: XP, ketepatan, waktu, dan konfeti. Padanan `LessonCompleteView` iOS.
// Ditampilkan oleh halaman Pelajaran (bukan rute sendiri).
import { Ikon, Kartu, PanggungDesa, Stiker, TokohDesa, Tombol } from '@base/components/atoms';
import { WARNA } from '@base/helper/constants/tema.constants';
import type { TuanRumah } from '../warga.constant';
import { judulHasil, pesan, type KunciPesan } from '@base/helper/message/id.message';
import { gayaVar } from '@base/helper/util/css.util';
import { formatWaktu } from '@base/helper/util/waktu.util';
import type { JenisStiker } from '@service/stiker.service';
import { useEffect, useRef } from 'react';
import './hasil.page.css';

/** Bahan layar hasil. */
export interface BahanHasil {
  /** XP yang didapat; null untuk sesi tanpa XP. */
  xp: number | null;
  ketepatan: number;
  detik: number;
  sempurna: boolean;
  /** Sesi latihan (judulnya berbeda). */
  latihan?: boolean;
  /** Stiker yang baru didapat (pertama kali pelajaran ini selesai). */
  stiker?: JenisStiker;
  tuan?: Pick<TuanRumah, 'tokoh' | 'latar'> & Partial<Pick<TuanRumah, 'tempat'>>;
  onLanjut: () => void;
}

/** Satu kotak statistik. Nama lengkapnya dibaca pembaca layar; isinya disembunyikan agar tidak terbaca dua kali. */
function Kotak({ judul, nilai, ikon, lingkar }: { judul: string; nilai: string; ikon: string; lingkar: string }) {
  return (
    <Kartu kelas="hasil__kotak" role="group" aria-label={pesan('hasil.kotak', { judul, nilai })}>
      <span className={`hasil__lingkar ${lingkar}`} aria-hidden="true"><Ikon nama={ikon} ukuran={16} /></span>
      <span className="hasil__nilai" aria-hidden="true">{nilai}</span>
      <span className="hasil__label" aria-hidden="true">{judul}</span>
    </Kartu>
  );
}

/** Konfeti sederhana dari elemen kecil yang jatuh (mati bila gerakan dikurangi, lewat CSS). */
function Konfeti() {
  const warna = [WARNA.aksi, WARNA.pilihan, WARNA.benar, WARNA.salah, WARNA.headphone];
  return (
    <div className="konfeti" aria-hidden="true">
      {Array.from({ length: 28 }, (_, i) => (
        <i key={i} style={gayaVar({ '--warna-konfeti': warna[i % warna.length]! }, { left: `${(i * 37) % 100}%`, animationDelay: `${((i * 13) % 10) / 10}s` })} />
      ))}
    </div>
  );
}

/** Layar hasil. Judulnya menerima fokus saat muncul. */
export function HasilPage(b: BahanHasil) {
  const judul = useRef<HTMLHeadingElement>(null);
  useEffect(() => { judul.current?.focus({ preventScroll: true }); }, []);
  return (
    <div className="hasil">
      <PanggungDesa tempat={b.tuan?.latar ?? 'pustaka'} tinggi={320} kelas="panggung-desa--hasil" reaksi="senang">
        {b.tuan && b.tuan.tokoh !== 'panda' ? <TokohDesa nama={b.tuan.tokoh} ukuran={180} bicara /> : null}
        <TokohDesa nama="panda" ukuran={b.tuan && b.tuan.tokoh !== 'panda' ? 130 : 170} />
      </PanggungDesa>
      <div className="lembar hasil__lembar">
      <h1 ref={judul} className="judul judul--besar" tabIndex={-1}>{judulHasil(b.sempurna, b.latihan)}</h1>
      {b.tuan?.tempat ? <p className="teks-kedua hasil__tempat">{pesan('hasil.tempat', { tempat: pesan(b.tuan.tempat) })}</p> : null}
      <div className="hasil__statistik">
        {b.xp !== null ? <Kotak judul={pesan('hasil.xp')} nilai={String(b.xp)} ikon="petir" lingkar="hasil__lingkar--aksi" /> : null}
        <Kotak judul={pesan('hasil.akurasi')} nilai={`${b.ketepatan}%`} ikon="sasaran" lingkar="hasil__lingkar--benar" />
        <Kotak judul={pesan('hasil.waktu')} nilai={formatWaktu(b.detik)} ikon="jam" lingkar="hasil__lingkar--pilihan" />
      </div>
      {b.stiker ? (
        <Kartu kelas="hasil__stiker">
          <Stiker jenis={b.stiker} ukuran={56} />
          <span><strong>{pesan('stiker.baru')}</strong><span>{pesan(`stiker.nama.${b.stiker}` as KunciPesan)}</span></span>
        </Kartu>
      ) : null}
      <Tombol onKlik={b.onLanjut}>{pesan('pelajaran.lanjut')}</Tombol>
      </div>
      <Konfeti />
    </div>
  );
}
