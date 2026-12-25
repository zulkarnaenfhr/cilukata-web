// Halaman Buku kesalahan: daftar soal yang pernah salah dan latihan untuk 10 teratas. Padanan `MistakeBookView` iOS.
import { Ikon, Kartu, Lencana, PenandaMemuat, TeksMarkdown, Tombol, TokohDesa } from '@base/components/atoms';
import { TombolKembali, KepalaGambar } from '@base/components/molecules';
import { TataLetakSatuKolom } from '@base/components/templates';
import type { Course, Exercise } from '@base/entity/course.model';
import { pesan } from '@base/helper/message/id.message';
import { label } from '@base/helper/message/label.message';
import { adaAksara } from '@base/helper/util/teks.util';
import { useHalaman, useLangganan, usePemuat, useRouter, useSession } from '@base/hooks';
import { correctAnswerText } from '@service/grading.service';
import { entriBuku, soalLatihan, type EntriBuku } from '@service/review.service';
import { useState } from 'react';
import { SesiSoal } from '../../belajar/pelajaran/sesi-soal.component';
import './buku.page.css';

/** Halaman buku: memuat materi dulu, lalu menampilkan daftarnya. */
export function BukuPage() {
  const session = useSession();
  const course = usePemuat(async () => {
    const materi = await session.course();
    await session.speech.ready(); // soal dengar di latihan bergantung pada ada tidaknya suara
    return materi;
  }, [session, session.language, session.modes.mode]);
  return course ? <BukuIsi course={course} /> : <PenandaMemuat />;
}

/** Daftar atau sesi latihan. */
function BukuIsi({ course }: { course: Course }) {
  const session = useSession();
  const [latihan, setLatihan] = useState<Exercise[] | null>(null);
  if (latihan) return <SesiSoal kind="review" soal={latihan} judul={pesan('buku.judul')} onTutup={() => setLatihan(null)} />;
  return <DaftarBuku course={course} onLatihan={setLatihan} session={session} />;
}

/** Satu soal yang pernah salah. */
function Baris({ entri }: { entri: EntriBuku }) {
  const e = entri.exercise;
  const soal = e.question ?? e.audio ?? '';
  return (
    <Kartu tag="article" kelas="buku__baris">
      {e.prompt ? <p className="buku__petunjuk"><TeksMarkdown teks={label(e.prompt)} /></p> : null}
      {soal ? <p className={adaAksara(soal) ? 'buku__soal hanzi' : 'buku__soal'}><TeksMarkdown teks={soal} /></p> : null}
      <p className="buku__jawaban"><TeksMarkdown teks={pesan('buku.jawaban', { jawaban: correctAnswerText(e) })} /></p>
      <Lencana><Ikon nama="silang" ukuran={12} />{pesan('buku.salah', { n: entri.mistake.wrong })}</Lencana>
    </Kartu>
  );
}

/** Daftar soal dan tombol latihan. */
function DaftarBuku({ course, session, onLatihan }: { course: Course; session: ReturnType<typeof useSession>; onLatihan: (soal: Exercise[]) => void }) {
  const router = useRouter();
  const progress = session.progress;
  useLangganan(progress);
  const akar = useHalaman<HTMLElement>(pesan('buku.judul'));
  const [kosong, setKosong] = useState(false);
  const daftar = entriBuku(progress.mistakes, course);

  /** Menyiapkan latihan; bila semua soal terlewati, pelajar diberi tahu. */
  const latih = (): void => {
    const soal = soalLatihan(daftar, session.listeningOff, session.speakingOff);
    setKosong(soal.length === 0);
    if (soal.length > 0) onLatihan(soal);
  };

  return (
    <TataLetakSatuKolom akarRef={akar} kelas="buku berlembar">
      <KepalaGambar tempat="pustaka" kembali={<TombolKembali bulat cadangan={() => router.go('/peta')} />}><TokohDesa nama="kura" ukuran={140} /></KepalaGambar>
      <div className="lembar">
      <h1 className="judul judul--besar" tabIndex={-1}>{pesan('buku.judul')}</h1>
      {daftar.length === 0 ? (
        <div className="buku__kosong"><span className="buku__ikon"><Ikon nama="buku" ukuran={22} /></span><p>{pesan('buku.kosong')}</p></div>
      ) : (
        <>
          <ul className="buku__daftar" aria-label={pesan('buku.daftar')}>
            {daftar.map((d) => <li key={d.exercise.key}><Baris entri={d} /></li>)}
          </ul>
          <div className="buku__bawah">
            <div role="status">{kosong ? <p className="teks-kedua">{pesan('buku.tidakBisa')}</p> : null}</div>
            <Tombol onKlik={latih}>{pesan('buku.latihan')}</Tombol>
          </div>
        </>
      )}
      </div>
    </TataLetakSatuKolom>
  );
}
