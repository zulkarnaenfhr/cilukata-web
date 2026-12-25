// Tab Video Call: pilih teman bicara dan topik, lalu mulai panggilan. Padanan `CallHubView` di iOS, tanpa AI dan
// tanpa kamera. Cerita panjang yang punya babak tersimpan menawarkan "Lanjut" atau "Mulai dari awal".
import { Ikon, Kartu, PenandaMemuat, PanggungDesa, TokohDesa, TokohPanggilan, Tombol } from '@base/components/atoms';
import { BarisTopik, KartuTokoh, PilihBahasa } from '@base/components/molecules';
import { TataLetakBertab, TataLetakSatuKolom } from '@base/components/templates';
import { JUMLAH_BABAK, type Tokoh } from '@base/entity/panggilan.model';
import { pesan } from '@base/helper/message/id.message';
import { label } from '@base/helper/message/label.message';
import { warnaUnit } from '@base/helper/constants/tema.constants';
import { useHalaman, useLangganan, usePemuat, useRouter, useSession } from '@base/hooks';
import { resolvePanggilan, type MuatanPanggilan, type TopikTampil } from '@resolver/panggilan.resolver';
import { pilihanBabak } from '@service/panggilan.service';
import { useState } from 'react';
import { PilihCerita } from './pilih-cerita.component';
import './hub.page.css';

/** Halaman hub Video Call. */
export function HubPanggilanPage() {
  const session = useSession();
  useLangganan(session.progress);
  const muatan = usePemuat(() => resolvePanggilan(session), [session, session.language, session.modes.mode]);
  if (!muatan) return <TataLetakBertab aktif="panggilan"><PenandaMemuat /></TataLetakBertab>;
  return <Hub muatan={muatan} />;
}

/** Keterangan status sesuai bahasa: Mode Anak, Mandarin, Inggris, atau Jepang. */
function keteranganStatus(anak: boolean, bahasa: string): string {
  if (anak) return pesan('panggilan.status.anak.isi');
  if (bahasa === 'english') return pesan('panggilan.status.isiInggris');
  return pesan(bahasa === 'japanese' ? 'panggilan.status.isiJepang' : 'panggilan.status.isi');
}

/** Keterangan suara dan mikrofon yang sedang tidak dipakai. */
function peringatanMati(dengarMati: boolean, bicaraMati: boolean): string | null {
  if (dengarMati && bicaraMati) return pesan('panggilan.mati.keduanya');
  if (bicaraMati) return pesan('panggilan.mati.bicara');
  return dengarMati ? pesan('panggilan.mati.dengar') : null;
}

/** Isi hub. */
function Hub({ muatan }: { muatan: MuatanPanggilan }) {
  const session = useSession();
  const router = useRouter();
  const akar = useHalaman<HTMLElement>(pesan('panggilan.judul'));
  const [idTokoh, setIdTokoh] = useState(session.tokohPanggilan);
  const [pilihan, setPilihan] = useState<TopikTampil | null>(null);
  const tokoh: Tokoh = muatan.tokoh.find((t) => t.id === idTokoh) ?? muatan.tokoh[0]!;
  const anak = session.modes.restricted;
  const progress = session.progress;
  // Di Mode Anak mikrofon memang tidak dipakai dan sudah dijelaskan di kartu status.
  const mati = peringatanMati(session.listeningOff, !anak && session.speakingOff);

  /** Membuka layar telepon; `babak` hanya untuk cerita panjang. */
  const telepon = (topik: TopikTampil, babak?: number): void => {
    session.tokohPanggilan = tokoh.id;
    router.go(`/panggilan/${encodeURIComponent(tokoh.id)}/${encodeURIComponent(topik.id)}${babak ? `/${babak}` : ''}`);
  };

  /** Memulai telepon, atau membuka lembar pilihan bila cerita punya babak tersimpan. */
  const buka = (topik: TopikTampil): void => {
    if (!muatan.cerita[topik.id]) { telepon(topik); return; }
    const babak = pilihanBabak(progress.storyChapter(topik.id));
    if (babak.length === 1) telepon(topik, babak[0]);
    else setPilihan(topik);
  };

  /** Kemajuan cerita panjang di baris topik. */
  const kemajuan = (id: string): string | undefined => {
    if (!muatan.cerita[id]) return undefined;
    const n = progress.storyChapter(id);
    if (n !== null) return pesan('panggilan.lanjutBabak', { n, total: JUMLAH_BABAK });
    return progress.storyFinished(id) ? pesan('panggilan.tamatCerita') : undefined;
  };

  /** Satu baris topik. */
  const baris = (t: TopikTampil, urutan: number, ikon: string, kunci: string) => (
    <li key={t.id}>
      <BarisTopik
        judul={t.judul} keterangan={t.terbuka ? t.keterangan : kunci} terkunci={!t.terbuka}
        selesai={progress.callDone(t.id)} kemajuan={kemajuan(t.id)} ikon={ikon} warna={warnaUnit(urutan)}
        onPilih={() => buka(t)}
      />
    </li>
  );

  // Kartu ajakan: obrolan bebas bila ada, selain itu topik terbuka pertama yang belum selesai.
  const unggulan = muatan.bebas ?? [...muatan.unit, ...muatan.bercerita].find((t) => t.terbuka && !progress.callDone(t.id));

  return (
    <TataLetakBertab aktif="panggilan" bahasa={muatan.bahasa}>
      <TataLetakSatuKolom akarRef={akar} kelas="hub">
        <div className="kepala-gambar">
          <PanggungDesa tempat="kota" kelas="panggung-desa--hub"><TokohDesa nama="kucing" ukuran={84} tunda={1} /><TokohDesa nama="kura" ukuran={90} /><TokohDesa nama="monyet" ukuran={84} tunda={2} /></PanggungDesa>
          <div className="atas">
            <span className="hub__merek">Cilukata</span>
            <PilihBahasa bahasa={session.language} onPilih={(b) => session.setLanguage(b)} />
          </div>
        </div>
        <div className="lembar">
        <div>
          <h1 className="hub__judul" tabIndex={-1}>{pesan('panggilan.mauDiMana')}</h1>
          <p className="teks-kedua"><span className="hub__ajakan">{pesan(anak ? 'panggilan.kepala.anak' : 'panggilan.kepala')}</span>{'. '}{pesan('panggilan.ajakan', { bahasa: pesan(`suara.bahasa.${muatan.bahasa}`) })}</p>
        </div>
        <ul className="hub__tokoh" aria-label={pesan('panggilan.pilihTokoh')}>
          {muatan.tokoh.map((t) => (
            <li key={t.id}><KartuTokoh tokoh={t} terpilih={t.id === tokoh.id} onPilih={() => { session.tokohPanggilan = t.id; setIdTokoh(t.id); }} /></li>
          ))}
        </ul>
        {unggulan ? (
          <Kartu kelas="hub__unggulan">
            <span className="foto hub__foto" aria-hidden="true"><TokohPanggilan tokoh={tokoh} ukuran={56} hiasan /></span>
            <span><strong>{unggulan.judul}</strong><span className="teks-kedua">{unggulan.keterangan}</span></span>
            <Tombol onKlik={() => buka(unggulan)}><Ikon nama="video" ukuran={20} />{pesan('panggilan.mulai')}</Tombol>
          </Kartu>
        ) : null}
        {mati ? <p className="hub__mati">{mati}</p> : null}
        <a className="hub__nonton" href="#/nonton">
          <span className="foto" aria-hidden="true"><Ikon nama="main" ukuran={24} /></span>
          <span><b>{pesan('nonton.judul')}</b><span className="teks-kedua">{pesan('nonton.isi')}</span></span>
        </a>

        <h2 className="judul">{pesan('panggilan.pilihTopik')}</h2>
        {muatan.bebas ? <ul className="hub__topik">{baris(muatan.bebas, 0, 'percakapan', '')}</ul> : null}
        {muatan.bercerita.length > 0 ? (
          <>
            <h3 className="judul">{pesan('panggilan.bercerita.judul')}</h3>
            <p className="teks-kedua">{pesan('panggilan.bercerita.isi')}</p>
            <ul className="hub__topik">{muatan.bercerita.map((t, i) => baris(t, i, 'buku', pesan('panggilan.kunciCerita')))}</ul>
          </>
        ) : null}
        <ul className="hub__topik">{muatan.unit.map((t, i) => baris(t, i, 'video', pesan('panggilan.kunciTopik')))}</ul>
        <div className="hub__status">
          <h2 className="hub__status-judul">{pesan(anak ? 'panggilan.status.anak.judul' : 'panggilan.status.judul')}</h2>
          <p className="teks-kedua">{keteranganStatus(anak, muatan.bahasa)}</p>
        </div>
        </div>
      </TataLetakSatuKolom>
      {pilihan ? (
        <PilihCerita
          judul={label(muatan.cerita[pilihan.id]!.judul)} nama={label(tokoh.nama)} babak={progress.storyChapter(pilihan.id)!}
          judulBabak={label(muatan.cerita[pilihan.id]!.babak[progress.storyChapter(pilihan.id)! - 1]!.judul)}
          onPilih={(n) => telepon(pilihan, n)} onTutup={() => setPilihan(null)}
        />
      ) : null}
    </TataLetakBertab>
  );
}
