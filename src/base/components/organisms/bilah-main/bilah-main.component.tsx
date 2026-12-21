// Bilah bawah peta: tombol "Main" untuk pelajaran sekarang (dengan tombol "ke pelajaran saat ini"),
// atau kartu penutup bila semua pelajaran sudah dilewati. Di keduanya ada tombol Buku kesalahan,
// dan di atasnya tombol Ulangan kosakata bila ada kartu yang menunggu.
import { Ikon, Kartu, Panda, Tombol } from '@base/components/atoms';
import { pesan } from '@base/helper/message/id.message';
import './bilah-main.component.css';

/** Pilihan bilah. */
export interface PropsBilahMain {
  /** Judul pelajaran sekarang; null bila semua sudah selesai. */
  judulSekarang: string | null;
  onMain: () => void;
  onKeSekarang: () => void;
  /** Tombol Buku kesalahan; `jumlah` 0 berarti tanpa angka. */
  buku?: { jumlah: number; onBuka: () => void };
  /** Tombol Ulangan kosakata; tidak tampil bila `jumlah` 0. */
  ulang?: { jumlah: number; onBuka: () => void };
}

/** Tombol Buku kesalahan. */
function TombolBuku({ jumlah, onBuka }: { jumlah: number; onBuka: () => void }) {
  return (
    <button type="button" className="btn btn--kedua main-bar__buku" aria-label={jumlah > 0 ? pesan('buku.tombol.aria', { n: jumlah }) : pesan('buku.judul')} onClick={onBuka}>
      <span className="main-bar__angka"><Ikon nama="buku" ukuran={20} />{jumlah > 0 ? jumlah : null}</span>
      <small>{pesan('buku.tombol')}</small>
    </button>
  );
}

/** Bilah Main. */
export function BilahMain({ judulSekarang, onMain, onKeSekarang, buku, ulang }: PropsBilahMain) {
  const tombolUlang = ulang && ulang.jumlah > 0 ? (
    <Tombol gaya="kedua" kelas="btn--kecil" onKlik={ulang.onBuka}><Ikon nama="buku" ukuran={20} />{pesan('kosakata.tombol', { n: ulang.jumlah })}</Tombol>
  ) : null;
  if (judulSekarang === null) {
    return (
      <div className="main-bar">
        {tombolUlang}
        <div className="main-bar__baris">
          <Kartu kelas="main-bar__selesai"><Panda ukuran={52} suasana="senang" />{pesan('peta.semuaSelesai')}</Kartu>
          {buku ? <TombolBuku {...buku} /> : null}
        </div>
      </div>
    );
  }
  return (
    <div className="main-bar">
      {tombolUlang}
      <div className="main-bar__baris">
        <button type="button" className="btn btn--utama main-bar__main" aria-label={pesan('peta.main.aria', { judul: judulSekarang })} onClick={onMain}>
          <span>{pesan('peta.main')}</span><small>{judulSekarang}</small>
        </button>
        {buku ? <TombolBuku {...buku} /> : null}
        <Tombol gaya="kedua" kelas="main-bar__lokasi" label={pesan('peta.keSaatIni')} onKlik={onKeSekarang}><Ikon nama="lokasi" ukuran={22} /></Tombol>
      </div>
    </div>
  );
}
