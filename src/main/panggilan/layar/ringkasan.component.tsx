// Ringkasan sesudah telepon: salam penutup, cerita yang disampaikan pelajar, lama, jumlah jawaban, dan XP.
import { Ikon, Lencana, TeksMarkdown, Tombol } from '@base/components/atoms';
import { pesan } from '@base/helper/message/id.message';
import { xpPanggilan } from '@service/panggilan.service';
import { useEffect, useRef, type ReactNode } from 'react';

/** Pilihan ringkasan. */
export interface PropsRingkasan {
  /** Gambar tokoh. */
  gambar: ReactNode;
  judul: string;
  /** Salam penutup atau keterangan bahwa cerita belum selesai. */
  catatan: string;
  koreksi: string;
  /** Kartu kalimat terakhir, bila kalimat itu yang mengakhiri panggilan atau babak. */
  penutup?: ReactNode;
  /** Kalimat cerita pelajar (topik bercerita). */
  rangkuman: readonly string[];
  /** Lama panggilan, sudah dalam mm:ss. */
  lama: string;
  jumlah: number;
  /** Latihan tambahan sesudah panggilan (tes dengar). */
  latihan?: ReactNode;
  /** Tulisan tombol penutup; bawaan "Selesai". */
  tombol?: string;
  onSelesai: () => void;
}

/** Layar ringkasan. */
export function Ringkasan({ gambar, judul, catatan, koreksi, penutup, rangkuman, lama, jumlah, latihan, tombol, onSelesai }: PropsRingkasan) {
  const kepala = useRef<HTMLHeadingElement>(null);
  useEffect(() => { kepala.current?.focus({ preventScroll: true }); }, []);
  return (
    <div className="ringkasan">
      {gambar}
      <h1 ref={kepala} className="judul judul--besar" tabIndex={-1}>{judul}</h1>
      {koreksi ? <p className="telepon__koreksi" role="status"><TeksMarkdown teks={koreksi} /></p> : null}
      {penutup}
      <p className="ringkasan__catatan">{catatan}</p>
      {rangkuman.length > 0 ? (
        <section className="ringkasan__cerita">
          <h2 className="judul">{pesan('panggilan.ceritamu')}</h2>
          <p lang="en-US">{rangkuman.join(' ')}</p>
        </section>
      ) : null}
      <p className="ringkasan__angka">
        <Lencana><Ikon nama="jam" ukuran={14} />{lama}</Lencana>
        <Lencana gaya="benar">{pesan('panggilan.jumlahJawaban', { n: jumlah })}</Lencana>
        <Lencana gaya="hadiah"><Ikon nama="petir" ukuran={14} />{pesan('panggilan.xp', { n: xpPanggilan(jumlah) })}</Lencana>
      </p>
      {latihan}
      <Tombol onKlik={onSelesai}>{tombol ?? pesan('panggilan.selesai')}</Tombol>
    </div>
  );
}
