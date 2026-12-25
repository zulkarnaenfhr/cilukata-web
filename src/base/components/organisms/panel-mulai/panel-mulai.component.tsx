// Panel "Mulai" sebuah pelajaran: lembar bawah di layar sempit, kolom kanan di layar lebar.
// Memuat tuan rumah, contoh kata, tombol mulai, dan (bila terkunci) tawaran lompat. Padanan `LessonStartSheet` iOS.
import { Ikon, TokohDesa, Tombol, type NamaTokoh } from '@base/components/atoms';
import { pesan } from '@base/helper/message/id.message';
import './panel-mulai.component.css';

/** Bahan panel. */
export interface PropsPanelMulai {
  judul: string;
  subjudul: string;
  /** Hewan tuan rumah tingkatnya. */
  tokoh: NamaTokoh;
  /** Contoh kata pelajaran (boleh kosong). */
  kata: readonly { hz: string; py?: string }[];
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
      <TokohDesa nama={p.tokoh} ukuran={100} />
      <div className="mulai__kepala">
        <div className="mulai__nama">
          <h2 className="judul" tabIndex={-1} data-fokus>{p.judul}</h2>
          <p className="teks-kedua">{p.subjudul}</p>
          <p className="teks-kedua">{[pesan('mulai.soal', { n: p.jumlahSoal }), pesan('mulai.xp', { n: p.selesai ? 5 : 10 }), p.selesai ? pesan('mulai.kali', { n: p.kali }) : ''].filter(Boolean).join(' · ')}</p>
        </div>
        <button type="button" className="bulat mulai__tutup" aria-label={pesan('umum.tutup')} onClick={p.onTutup}><Ikon nama="silang" ukuran={20} /></button>
      </div>
      {p.kata.length > 0 ? (
        <ul className="mulai__kata">
          {p.kata.map((k) => <li key={k.hz}><span className="pajang">{k.hz}</span>{k.py ? <span className="teks-kedua">{k.py}</span> : null}</li>)}
        </ul>
      ) : null}
      {p.terbuka ? (
        <Tombol onKlik={p.onMulai}>{pesan(p.selesai ? 'mulai.ulangi' : 'mulai.mulai')}</Tombol>
      ) : (
        <>
          <p className="mulai__kunci"><Ikon nama="kunci" ukuran={16} />{pesan('mulai.terkunci', { n: p.dilewati })}</p>
          <Tombol gaya="kedua" onKlik={p.onLompat}><Ikon nama="lompat" ukuran={20} />{pesan('mulai.lompat')}</Tombol>
        </>
      )}
    </section>
  );
}
