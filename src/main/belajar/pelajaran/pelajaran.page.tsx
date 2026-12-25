// Halaman pelajaran: memuat pelajaran, menampilkan pemanasan 1 menit bila syaratnya terpenuhi, lalu pelajarannya.
// Jalannya soal ada di `SesiSoal`. Padanan `LessonFlowView` di iOS.
import { PenandaMemuat, Tombol } from '@base/components/atoms';
import { LayarPesan } from '@base/components/molecules';
import { TataLetakSatuKolom } from '@base/components/templates';
import type { Course, Lesson } from '@base/entity/course.model';
import { tuanRumah } from '../warga.constant';
import { pesan } from '@base/helper/message/id.message';
import { label } from '@base/helper/message/label.message';
import { useHalaman, usePemuat, useRouter, useSession } from '@base/hooks';
import { resolvePelajaran } from '@resolver/pelajaran.resolver';
import { pemanasanUntuk } from '@service/review.service';
import { useEffect, useState } from 'react';
import { SesiSoal } from './sesi-soal.component';

/** Halaman pelajaran `lessonId`: memuat dulu (lewat resolver), lalu menjalankan sesi. */
export function PelajaranPage({ lessonId }: { lessonId: string }) {
  const session = useSession();
  const data = usePemuat(() => resolvePelajaran(session, lessonId), [session, lessonId]);
  if (!data) return <PenandaMemuat />;
  if (data.status === 'siap') return <AlurPelajaran lesson={data.lesson} course={data.course} />;
  return <PesanPelajaran terkunci={data.status === 'terkunci'} />;
}

/** Pemanasan dulu (bila perlu), lalu pelajaran yang dipilih. */
function AlurPelajaran({ lesson, course }: { lesson: Lesson; course: Course }) {
  const session = useSession();
  const router = useRouter();
  const [pemanasan, setPemanasan] = useState(() => pemanasanUntuk(lesson, session.progress, course, session.listeningOff));
  // Jatah hari ini terpakai begitu pemanasan tampil, selesai atau tidak.
  useEffect(() => { if (pemanasan.length > 0) session.progress.markWarmupShown(); }, []);
  const keluar = (): void => router.go('/peta');
  const tuan = tuanRumah(course, lesson);

  if (pemanasan.length > 0) {
    const lanjut = (): void => setPemanasan([]);
    return <SesiSoal key="pemanasan" tuan={tuan} kind="warmup" soal={pemanasan} judul={pesan('pemanasan.judul')} onTutup={lanjut} onSelesai={lanjut} />;
  }
  return <SesiSoal key="pelajaran" tuan={tuan} kind="lesson" lesson={lesson} soal={lesson.exercises} judul={label(lesson.title)} onTutup={keluar} />;
}

/** Layar sederhana dengan satu pesan dan tombol kembali ke peta. */
function PesanPelajaran({ terkunci }: { terkunci: boolean }) {
  const router = useRouter();
  const judul = pesan(terkunci ? 'pelajaran.terkunci.judul' : 'pelajaran.tidakAda.judul');
  const akar = useHalaman<HTMLElement>(judul);
  return (
    <TataLetakSatuKolom akarRef={akar}>
      <LayarPesan ikon="kunci" tempat="kota" tokoh="monyet" judul={judul} isi={pesan(terkunci ? 'pelajaran.terkunci.isi' : 'pelajaran.tidakAda.isi')}>
        <Tombol onKlik={() => router.go('/peta')}>{pesan('umum.kePeta')}</Tombol>
      </LayarPesan>
    </TataLetakSatuKolom>
  );
}
