// Halaman Panduan unit: ringkasan tata bahasa dan catatan budaya dari buku modul, dengan contoh yang bisa didengar.
// Padanan `GuideView` di iOS. Dibuka dari tombol "Panduan" di spanduk unit.
import { Ikon, PenandaMemuat, Kartu, TeksMarkdown, Tombol } from '@base/components/atoms';
import { BarisContoh } from '@base/components/organisms';
import { TataLetakSatuKolom } from '@base/components/templates';
import type { CourseUnit, GuideEntry } from '@base/entity/course.model';
import { warnaUnit } from '@base/helper/constants/tema.constants';
import { pesan } from '@base/helper/message/id.message';
import { label } from '@base/helper/message/label.message';
import { gayaVar } from '@base/helper/util/css.util';
import { adaAksara } from '@base/helper/util/teks.util';
import { useHalaman, usePemuat, useRouter, useSession, useSimpanKata } from '@base/hooks';
import { resolvePanduanUnit } from '@resolver/panduan-unit.resolver';
import { useEffect } from 'react';
import './panduan-unit.page.css';

/** Halaman panduan untuk unit `unitId`. Unit yang tidak ada (mis. tertutup di Mode Anak) tampil sebagai "tidak ada". */
export function PanduanUnitPage({ unitId }: { unitId: string }) {
  const session = useSession();
  const data = usePemuat(() => resolvePanduanUnit(session, unitId), [session, unitId]);
  if (!data) return <PenandaMemuat />;
  return data.temu ? <PanduanIsi unit={data.temu.unit} indeks={data.temu.indeks} /> : <PanduanTidakAda />;
}

/** Tombol kecil kembali ke peta. */
function TombolTutup() {
  const router = useRouter();
  return <Tombol gaya="kedua" kelas="btn--kecil" onKlik={() => router.go('/peta')}><Ikon nama="kembali" ukuran={20} />{pesan('umum.tutup')}</Tombol>;
}

/** Keterangan bahwa unit tidak tersedia. */
function PanduanTidakAda() {
  const akar = useHalaman<HTMLElement>(pesan('panduan.tidakAda.judulTab'));
  return (
    <TataLetakSatuKolom tengah akarRef={akar}>
      <h1 tabIndex={-1}>{pesan('panduan.tidakAda.judul')}</h1>
      <p>{pesan('panduan.tidakAda.isi')}</p>
      <TombolTutup />
    </TataLetakSatuKolom>
  );
}

/** Satu kartu panduan (judul, isi, contoh). */
function KartuPanduan({ g }: { g: GuideEntry }) {
  const session = useSession();
  const simpan = useSimpanKata(session);
  return (
    <Kartu tag="article" kelas="kartu-panduan">
      <h2>{label(g.title)}</h2>
      {g.body ? <p className="teks-isi"><TeksMarkdown teks={g.body} /></p> : null}
      {(g.examples ?? []).map((c, i) => (
        <BarisContoh key={i} contoh={c} speech={session.speech} showPinyin={session.showPinyin} kursusInggris={session.language === 'english'} simpan={simpan(c)} />
      ))}
    </Kartu>
  );
}

/** Isi panduan untuk satu unit. */
function PanduanIsi({ unit, indeks }: { unit: CourseUnit; indeks: number }) {
  const session = useSession();
  const akar = useHalaman<HTMLElement>(pesan('panduan.judulTab', { unit: label(unit.title) }));
  // Bacaan yang masih jalan dihentikan saat halaman ditinggalkan.
  useEffect(() => () => session.speech.stop(), [session]);
  const hanzi = unit.zh && adaAksara(unit.zh) ? unit.zh : null;
  // Judul Inggris terlalu panjang untuk hiasan besar, jadi ikut di baris label.
  const judul = label(unit.subtitle);
  // Di tampilan Inggris judulnya bisa sama dengan nama Inggris di data; tidak ditulis dua kali.
  const baris = pesan('panduan.label', { unit: label(unit.title) }) + (!hanzi && unit.zh && unit.zh !== judul ? ` · ${unit.zh}` : '');
  return (
    <TataLetakSatuKolom kelas="panduan" akarRef={akar}>
      <div className="panduan__bar"><TombolTutup /></div>
      <div className="panduan__isi">
        <div className="panduan__spanduk" style={gayaVar({ '--warna-unit': warnaUnit(indeks) })}>
          <div>
            <div className="panduan__label">{baris}</div>
            <h1 className="judul" tabIndex={-1}>{judul}</h1>
          </div>
          {hanzi ? <span className="panduan__hiasan hanzi" aria-hidden="true">{hanzi}</span> : null}
        </div>
        <p className="teks-kedua">{pesan('panduan.intro')}</p>
        {(unit.guide ?? []).map((g, i) => <KartuPanduan key={i} g={g} />)}
      </div>
    </TataLetakSatuKolom>
  );
}
