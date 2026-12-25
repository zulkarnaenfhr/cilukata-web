// Daftar percakapan untuk disimak (`/menyimak`), dikelompokkan per Bagian materi.
import { Ikon, PenandaMemuat, TokohDesa } from '@base/components/atoms';
import { KepalaGambar, TombolKembali } from '@base/components/molecules';
import { TataLetakBertab, TataLetakSatuKolom } from '@base/components/templates';
import { pesan } from '@base/helper/message/id.message';
import { label } from '@base/helper/message/label.message';
import { daftarCerita } from '@base/helper/util/menyimak.util';
import { useHalaman, useLangganan, usePemuat, useRouter, useSession } from '@base/hooks';
import type { Course } from '@base/entity/course.model';
import '../menyimak.page.css';

export function DaftarSimakPage() {
  const session = useSession();
  const course = usePemuat(() => session.course(), [session, session.language, session.modes.mode]);
  return (
    <TataLetakBertab aktif="belajar" bahasa={session.language}>
      {course ? <Isi course={course} /> : <PenandaMemuat />}
    </TataLetakBertab>
  );
}

function Isi({ course }: { course: Course }) {
  const session = useSession();
  const router = useRouter();
  useLangganan(session.progress);
  const akar = useHalaman<HTMLElement>(pesan('simak.judul'));
  const cerita = daftarCerita(course);
  const bagian = [...new Set(cerita.map((c) => c.bagian))];
  return (
    <TataLetakSatuKolom akarRef={akar} kelas="simak-daftar berlembar">
      <KepalaGambar tempat="taman" tinggi={320} kembali={<TombolKembali bulat cadangan={() => router.go('/peta')} />}><TokohDesa nama="kelinci" ukuran={156} /><TokohDesa nama="beruang" ukuran={162} tunda={2} /></KepalaGambar>
      <div className="lembar">
      <h1 className="judul judul--besar" tabIndex={-1}>{pesan('simak.judul')}</h1>
      <p className="teks-kedua">{pesan('simak.isi')}</p>
      {bagian.map((b) => (
        <section key={b} className="simak-daftar__bagian">
          <h2 className="judul">{label(b)}</h2>
          <ul className="simak-daftar__daftar">
            {cerita.filter((c) => c.bagian === b).map((c) => {
              const sudah = session.progress.sudahDisimak(c.id);
              return (
                <li key={c.id}>
                  <a className="simak-daftar__cerita" href={`#/menyimak/${encodeURIComponent(c.id)}`}>
                    <Ikon nama={sudah ? 'periksa' : 'main'} ukuran={20} />
                    <span className="simak-daftar__judul">{label(c.judul)}</span>
                    <span className="teks-kedua">{sudah ? pesan('simak.sudah') : pesan('simak.baris', { n: c.baris.length })}</span>
                  </a>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
      </div>
    </TataLetakSatuKolom>
  );
}
