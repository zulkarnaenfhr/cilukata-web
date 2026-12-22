// Layar pertama pada pemakaian pertama: "Siapa yang main?". Tidak bisa dilewati; aplikasi baru terbuka setelah mode
// dipilih (lihat `app.component.tsx`). Padanan `ModePickerView` di iOS, tanpa PIN orang tua.
import { Kartu, Panda } from '@base/components/atoms';
import { PilihTampilan } from '@base/components/molecules';
import { TataLetakSatuKolom } from '@base/components/templates';
import { pesan } from '@base/helper/message/id.message';
import { useHalaman, useSession } from '@base/hooks';
import './pilih.page.css';

/** Dua kartu pilihan mode. */
export function PilihModePage() {
  const session = useSession();
  const akar = useHalaman<HTMLElement>(pesan('mode.judulTab'));
  const pilihan = [
    { id: 'anak', judul: pesan('mode.anak'), isi: pesan('mode.anak.isi'), pilih: () => session.modes.chooseKids() },
    { id: 'dewasa', judul: pesan('mode.dewasa'), isi: pesan('mode.dewasa.isi'), pilih: () => session.modes.chooseAdult() },
  ];
  return (
    <TataLetakSatuKolom tengah akarRef={akar}>
      <PilihTampilan bahasa={session.tampilan.bahasa} onPilih={(b) => session.tampilan.pilih(b)} />
      <Panda ukuran={110} />
      <h1 className="judul judul--besar" tabIndex={-1}>{pesan('mode.judul')}</h1>
      {pilihan.map((p) => (
        <Kartu key={p.id} tag="button" kelas="pilih-mode__kartu" onClick={p.pilih}>
          <span className="judul">{p.judul}</span>
          <span className="teks-kedua">{p.isi}</span>
        </Kartu>
      ))}
      <p className="teks-kedua">{pesan('mode.catatan')}</p>
    </TataLetakSatuKolom>
  );
}
