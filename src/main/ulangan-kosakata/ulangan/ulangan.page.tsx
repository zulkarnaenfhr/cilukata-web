// Halaman Ulangan kosakata: depan kata dan suara, balik cara baca dan arti, lalu penilaian diri. Antrean diisi sekali
// saat dibuka; yang lupa kembali ke akhir antrean. Padanan `VocabReviewView` di iOS.
import { Ikon, PenandaMemuat, Tombol, TokohDesa } from '@base/components/atoms';
import { LayarPesan, KepalaGambar } from '@base/components/molecules';
import { KartuUlang } from '@base/components/organisms';
import { TataLetakSatuKolom } from '@base/components/templates';
import type { Course } from '@base/entity/course.model';
import { pesan } from '@base/helper/message/id.message';
import { idKata } from '@base/helper/util/kata.util';
import { useHalaman, usePemuat, useRouter, useSession } from '@base/hooks';
import type { Penilaian } from '@service/jadwal.service';
import { BATAS_SESI, kataUlangan, type KataUlangan } from '@service/vocab-review.service';
import { useState } from 'react';
import './ulangan.page.css';

/** Halaman ulangan: memuat materi dulu. */
export function UlanganPage() {
  const session = useSession();
  const course = usePemuat(() => session.course(), [session]);
  return course ? <UlanganIsi course={course} /> : <PenandaMemuat />;
}

/** Sesi mengulang. */
function UlanganIsi({ course }: { course: Course }) {
  const session = useSession();
  const router = useRouter();
  const progress = session.progress;
  const akar = useHalaman<HTMLElement>(pesan('kosakata.judul'));
  const [antre, setAntre] = useState<KataUlangan[]>(() => progress.vocabWaiting(kataUlangan(course, progress)).slice(0, BATAS_SESI));
  const [diulas, setDiulas] = useState(0);
  /** Naik tiap kartu, supaya kartu yang diulang karena lupa mulai tertutup lagi. */
  const [langkah, setLangkah] = useState(0);
  const tutup = (): void => { session.speech.stop(); router.go('/peta'); };

  /** Menyimpan penilaian lalu pindah ke kartu berikutnya. */
  const nilai = (n: Penilaian): void => {
    const [ini, ...sisa] = antre as [KataUlangan, ...KataUlangan[]];
    progress.reviewVocab(idKata(ini.word, ini.py), n);
    setAntre(n === 'lupa' ? [...sisa, ini] : sisa);
    if (n !== 'lupa') setDiulas(diulas + 1);
    setLangkah(langkah + 1);
  };

  const depan = antre[0];
  return (
    <TataLetakSatuKolom akarRef={akar} kelas="kosakata berlembar">
      <KepalaGambar tempat="kebun" kembali={depan ? <button type="button" className="bulat" aria-label={pesan('umum.tutup')} onClick={tutup}><Ikon nama="silang" /></button> : undefined}><TokohDesa nama="kelinci" ukuran={150} /></KepalaGambar>
      <div className="lembar">
      <h1 className="judul judul--besar" tabIndex={-1}>{pesan('kosakata.judul')}</h1>
      {depan ? (
        <KartuUlang key={langkah} sisa={antre.length} kata={depan.word} py={depan.py} arti={depan.meaning} speech={session.speech} suaraDepan onNilai={nilai} />
      ) : (
        <LayarPesan tempat="kebun" tokoh="kelinci" tingkat={2} judul={pesan('ulang.selesai')} isi={pesan('ulang.hasil', { n: diulas })} suasana="senang">
          <Tombol onKlik={tutup}>{pesan('umum.kembali')}</Tombol>
        </LayarPesan>
      )}
      </div>
    </TataLetakSatuKolom>
  );
}
