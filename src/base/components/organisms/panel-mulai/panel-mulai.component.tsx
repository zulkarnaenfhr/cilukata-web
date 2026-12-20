// Panel "Mulai" sebuah pelajaran: lembar bawah di layar sempit, kolom kanan di layar lebar.
// Memuat ringkasan pelajaran, tombol mulai, dan (bila terkunci) tawaran lompat. Padanan `LessonStartSheet` iOS.
import { Ikon, Lencana, Tombol } from '@base/components/atoms';
import { ikonDariMateri } from '@base/helper/constants/ikon.constants';
import { pesan } from '@base/helper/message/id.message';
import { gayaVar } from '@base/helper/util/css.util';
import './panel-mulai.component.css';

/** Bahan panel. */
export interface PropsPanelMulai {
  judul: string;
  subjudul: string;
  /** Nama ikon pelajaran dari materi. */
  ikon: string;
  /** "Unit 1 · Salam". */
  unit: string;
  /** Warna unit (kode heksa dari tema). */
  warna: string;
  jumlahSoal: number;
  /** Pelajaran sudah terbuka (bisa dimulai). */
  terbuka: boolean;
  selesai: boolean;
  /** Sudah berapa kali diselesaikan. */
  kali: number;
  /** Jumlah pelajaran sebelumnya yang akan dilewati bila melompat. */
  dilewati: number;
  onMulai: () => void;
  onLompat: () => void;
  onTutup: () => void;
}

/** Panel mulai pelajaran. Judulnya (`data-fokus`) menerima fokus saat panel dibuka. */
export function PanelMulai(p: PropsPanelMulai) {
  return (
    <section className="mulai" aria-label={pesan('mulai.aria', { judul: p.judul })}>
      <div className="mulai__kepala" style={gayaVar({ '--warna-unit': p.warna })}>
        <span className="mulai__ikon"><Ikon nama={ikonDariMateri(p.ikon)} ukuran={24} /></span>
        <div className="mulai__nama">
          <div className="mulai__unit">{p.unit}</div>
          <h2 className="judul" tabIndex={-1} data-fokus>{p.judul}</h2>
        </div>
        <button type="button" className="mulai__tutup" aria-label={pesan('umum.tutup')} onClick={p.onTutup}><Ikon nama="silang" ukuran={20} /></button>
      </div>
      <div className="mulai__isi">
        <p className="teks-kedua">{p.subjudul}</p>
        <div className="mulai__lencana">
          <Lencana><Ikon nama="daftar" ukuran={14} />{pesan('mulai.soal', { n: p.jumlahSoal })}</Lencana>
          <Lencana gaya="hadiah"><Ikon nama="petir" ukuran={14} />{pesan('mulai.xp', { n: p.selesai ? 5 : 10 })}</Lencana>
          {p.selesai ? <Lencana gaya="benar"><Ikon nama="periksa" ukuran={14} />{pesan('mulai.kali', { n: p.kali })}</Lencana> : null}
        </div>
        {p.terbuka ? (
          <Tombol onKlik={p.onMulai}>{pesan(p.selesai ? 'mulai.ulangi' : 'mulai.mulai')}</Tombol>
        ) : (
          <>
            <p className="mulai__kunci"><Ikon nama="kunci" ukuran={16} />{pesan('mulai.terkunci', { n: p.dilewati })}</p>
            <Tombol gaya="kedua" onKlik={p.onLompat}><Ikon nama="lompat" ukuran={20} />{pesan('mulai.lompat')}</Tombol>
          </>
        )}
      </div>
    </section>
  );
}
