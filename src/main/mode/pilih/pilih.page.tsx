// Layar pertama pada pemakaian pertama: "Siapa yang main?". Tidak bisa dilewati; aplikasi baru terbuka setelah mode
// dipilih (lihat `app.component.tsx`). Padanan `ModePickerView` di iOS, tanpa PIN orang tua.
import { Ikon } from '@base/components/atoms';
import { LayarPesan, PilihTampilan } from '@base/components/molecules';
import { TataLetakSatuKolom } from '@base/components/templates';
import { pesan } from '@base/helper/message/id.message';
import { useHalaman, useSession } from '@base/hooks';
import './pilih.page.css';

/** Dua kartu pilihan mode. */
export function PilihModePage() {
  const session = useSession();
  const akar = useHalaman<HTMLElement>(pesan('mode.judulTab'));
  const pilihan = [
    { id: 'anak', ikon: 'mikMati', judul: pesan('mode.anak'), isi: pesan('mode.anak.isi'), pilih: () => session.modes.chooseKids() },
    { id: 'dewasa', ikon: 'mik', judul: pesan('mode.dewasa'), isi: pesan('mode.dewasa.isi'), pilih: () => session.modes.chooseAdult() },
  ];
  return (
    <TataLetakSatuKolom tengah akarRef={akar}>
      <LayarPesan tempat="kota" tinggi={320} tokoh="panda" judul={pesan('mode.judul')}>
        {pilihan.map((p) => (
          <button key={p.id} type="button" className="pilih-mode__kartu" onClick={p.pilih}>
            <Ikon nama={p.ikon} ukuran={22} />
            <span><b>{p.judul}</b><span className="teks-kedua">{p.isi}</span></span>
            <Ikon nama="kembali" ukuran={16} />
          </button>
        ))}
        <p className="teks-kedua">{pesan('mode.catatan')}</p>
        <PilihTampilan bahasa={session.tampilan.bahasa} onPilih={(b) => session.tampilan.pilih(b)} />
      </LayarPesan>
    </TataLetakSatuKolom>
  );
}
