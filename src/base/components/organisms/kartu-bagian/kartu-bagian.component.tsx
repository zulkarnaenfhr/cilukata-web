// Kepala satu Bagian di peta: judul, tingkat CEFR, keterangan, dan tombol "Mulai dari bagian ini".
import { Ikon, Tombol } from '@base/components/atoms';
import { pesan } from '@base/helper/message/id.message';
import './kartu-bagian.component.css';

/** Pilihan kartu bagian. */
export interface PropsKartuBagian {
  judul: string;
  /** Tingkat CEFR (A1, B2, ...), bila ada. */
  tingkat?: string;
  subjudul: string;
  /** Materi uji coba: ditulis AI dan belum dicek penutur asli. */
  beta?: boolean;
  /** Tombol "Mulai dari bagian ini" hanya ada bila diberi aksinya. */
  onMulaiDariSini?: () => void;
}

/** Kartu bagian. */
export function KartuBagian({ judul, tingkat, beta, subjudul, onMulaiDariSini }: PropsKartuBagian) {
  return (
    <section className="bagian" aria-label={judul}>
      <div className="bagian__atas">
        <h2 className="bagian__judul">{judul}</h2>
        {tingkat ? <span className="bagian__tingkat">{tingkat}</span> : null}
        {beta ? <span className="bagian__beta">{pesan('peta.beta')}</span> : null}
      </div>
      <p className="bagian__sub">{subjudul}</p>
      {onMulaiDariSini ? <Tombol gaya="kedua" onKlik={onMulaiDariSini}><Ikon nama="lompat" ukuran={20} />{pesan('peta.mulaiBagian')}</Tombol> : null}
    </section>
  );
}
