// Album stiker: semua jenis stiker, yang sudah didapat berwarna beserta jumlahnya, yang belum hanya bayangan.
import { Stiker } from '@base/components/atoms';
import { pesan, type KunciPesan } from '@base/helper/message/id.message';
import type { albumStiker } from '@service/stiker.service';
import './album-stiker.component.css';

/** Album stiker (hasil `albumStiker`). */
export function AlbumStiker({ album }: { album: ReturnType<typeof albumStiker> }) {
  const didapat = album.filter((s) => s.jumlah > 0).length;
  return (
    <section className="album">
      <h2 className="judul">{pesan('stiker.album.judul', { n: didapat })}</h2>
      <p className="teks-kedua">{pesan('stiker.album.ket')}</p>
      <ul className="album__rak">
        {album.map(({ jenis, jumlah }) => (
          <li
            key={jenis} className={`album__slot${jumlah === 0 ? ' album__slot--belum' : ''}`}
            aria-label={jumlah === 0 ? pesan('stiker.album.belum') : pesan('stiker.album.punya', { nama: pesan(`stiker.nama.${jenis}` as KunciPesan), n: jumlah })}
          >
            <Stiker jenis={jenis} ukuran={40} />
            {jumlah > 1 ? <span className="album__jumlah" aria-hidden="true">×{jumlah}</span> : null}
          </li>
        ))}
      </ul>
    </section>
  );
}
