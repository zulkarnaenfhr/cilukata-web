// Papan latihan menulis satu aksara (padanan `WritingPadView` di iOS): pelajar menggores satu per satu sesuai urutan.
// Goresan yang cocok menjadi tinta; yang meleset memerah sebentar; setelah beberapa kali meleset ditampilkan petunjuk
// (2 kali saat menjiplak, 3 kali saat menulis dari ingatan). Saat menjiplak ada bayangan aksaranya.
import { GoresanJalan, KisiHanzi } from '@base/components/atoms';
import { SISI_GORESAN, TRANSFORM_GORESAN, type DataGoresan, type Titik } from '@base/entity/kamus.model';
import { pesan } from '@base/helper/message/id.message';
import { pathGaris } from '@base/helper/util/goresan.util';
import { useTunda } from '@base/hooks';
import { goresanSesuai, terlaluPendek } from '@service/stroke-matcher.service';
import { useRef, useState, type PointerEvent } from 'react';
import './papan-tulis.component.css';

/** Lama goresan salah tetap terlihat (md). */
const LAMA_SALAH = 350;

/** Pilihan papan. */
export interface PropsPapanTulis {
  ch: string;
  data: DataGoresan;
  /** Menjiplak (ada bayangan) atau dari ingatan. */
  mode: 'jiplak' | 'ingatan';
  ukuran: number;
  /** Semua goresan selesai; `salah` = banyaknya goresan yang meleset. */
  onSelesai: (salah: number) => void;
}

/** Papan menulis. Untuk mengulang dari awal, beri `key` baru. */
export function PapanTulis({ ch, data, mode, ukuran, onSelesai }: PropsPapanTulis) {
  const jumlah = data.medians.length;
  const [selesai, setSelesai] = useState(0);
  const [goresan, setGoresan] = useState<Titik[]>([]);
  const [keliru, setKeliru] = useState(false);
  const [petunjuk, setPetunjuk] = useState(0);
  /** Titik goresan yang sedang dibuat (null: jari tidak menempel). */
  const titik = useRef<Titik[] | null>(null);
  /** Penunjuk pemilik goresan itu; jari atau telapak lain diabaikan. */
  const penunjuk = useRef(0);
  const meleset = useRef({ beruntun: 0, semua: 0 });
  /** Nomor tinta merah yang sedang tampil, supaya jadwal yang sudah basi diabaikan. */
  const merah = useRef(0);
  const tunda = useTunda();
  const tamat = selesai >= jumlah;

  /** Posisi penunjuk dalam kotak 1024. */
  const posisi = (e: PointerEvent<SVGSVGElement>): Titik => {
    const kotak = e.currentTarget.getBoundingClientRect();
    const k = SISI_GORESAN / (kotak.width || ukuran);
    return { x: (e.clientX - kotak.left) * k, y: (e.clientY - kotak.top) * k };
  };

  /** Menghapus tinta merah, lalu menampilkan petunjuk bila sudah cukup sering meleset. */
  const hapusMerah = (): void => {
    merah.current++;
    setGoresan([]);
    setKeliru(false);
    if (meleset.current.beruntun >= (mode === 'ingatan' ? 3 : 2)) setPetunjuk((n) => n + 1);
  };

  const mulai = (e: PointerEvent<SVGSVGElement>): void => {
    if (tamat || e.button > 0 || titik.current) return;
    // Anak yang langsung mencoba lagi tidak perlu menunggu tinta merah hilang.
    if (keliru) hapusMerah();
    e.currentTarget.setPointerCapture?.(e.pointerId);
    penunjuk.current = e.pointerId;
    titik.current = [posisi(e)];
    setGoresan(titik.current);
  };
  const gerak = (e: PointerEvent<SVGSVGElement>): void => {
    if (!titik.current || e.pointerId !== penunjuk.current) return;
    titik.current = [...titik.current, posisi(e)];
    setGoresan(titik.current);
  };
  /** Goresan dibatalkan sistem (atau penunjuknya hilang tanpa diangkat). */
  const batal = (e: PointerEvent<SVGSVGElement>): void => {
    if (!titik.current || e.pointerId !== penunjuk.current) return;
    titik.current = null;
    setGoresan([]);
  };
  /** Menilai goresan yang baru dibuat. */
  const angkat = (e: PointerEvent<SVGSVGElement>): void => {
    if (e.pointerId !== penunjuk.current) return;
    const dibuat = titik.current;
    titik.current = null;
    if (!dibuat || terlaluPendek(dibuat, data.medians[selesai]!)) { setGoresan([]); return; }
    if (goresanSesuai(dibuat, data.medians, selesai)) {
      setGoresan([]);
      setPetunjuk(0);
      meleset.current.beruntun = 0;
      setSelesai(selesai + 1);
      if (selesai + 1 === jumlah) onSelesai(meleset.current.semua);
      return;
    }
    meleset.current = { beruntun: meleset.current.beruntun + 1, semua: meleset.current.semua + 1 };
    setKeliru(true);
    const nomor = ++merah.current;
    tunda(LAMA_SALAH, () => { if (nomor === merah.current) hapusMerah(); });
  };

  const keadaan = tamat ? pesan('tulis.tamat') : keliru ? pesan('tulis.meleset') : pesan('tulis.goresanKe', { ke: selesai + 1, n: jumlah });
  return (
    <div className="papan">
      <KisiHanzi
        ukuran={ukuran} label={pesan('tulis.papan', { huruf: ch })} kelas="papan__kisi"
        onPointerDown={mulai} onPointerMove={gerak} onPointerUp={angkat} onPointerCancel={batal} onLostPointerCapture={batal}
      >
        <g transform={TRANSFORM_GORESAN}>
          {data.outlines.map((d, i) => {
            if (i < selesai) return <path key={i} className={tamat ? 'goresan goresan--jadi' : 'goresan goresan--tinta'} d={d} />;
            return mode === 'jiplak' ? <path key={i} className="goresan goresan--bayang" d={d} /> : null;
          })}
        </g>
        {petunjuk > 0 && !tamat ? <GoresanJalan key={`${selesai}-${petunjuk}`} outline={data.outlines[selesai]!} median={data.medians[selesai]!} /> : null}
        {/* Titik mulai goresan berikutnya saat menjiplak. */}
        {mode === 'jiplak' && !tamat ? <><circle className="papan__halo" cx={data.medians[selesai]![0]!.x} cy={data.medians[selesai]![0]!.y} r="62" /><circle className="papan__mulai" cx={data.medians[selesai]![0]!.x} cy={data.medians[selesai]![0]!.y} r="30" /></> : null}
        {goresan.length > 1 ? <path className={`papan__jari${keliru ? ' papan__jari--salah' : ''}`} d={pathGaris(goresan)} /> : null}
      </KisiHanzi>
      <p className="papan__keadaan"><span role="status">{keadaan}</span>{mode === 'jiplak' && !tamat && !keliru ? pesan('tulis.titikMerah') : null}</p>
    </div>
  );
}
