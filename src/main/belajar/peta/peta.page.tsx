// Halaman Peta belajar: kartu tiap Bagian, spanduk unit yang menempel di atas saat digulir, kartu pelajaran,
// dan satu tombol "Main" di bawah. Di layar lebar (>= 900 px) daftar di kiri dan panel mulai di kanan,
// di layar sempit panel menjadi lembar bawah. Padanan `HomeView` di iOS, termasuk
// ajakan tes penempatan, kartu ujian akhir
// unit, serta tombol Buku kesalahan dan Ulangan kosakata. Aturan data ada di `ProgressStore`; halaman ini hanya menyusun tampilan.
import { Ikon, Panda, Peringatan, PenandaMemuat } from '@base/components/atoms';
import { KartuPemberitahuan, KotakTanya } from '@base/components/molecules';
import { BilahMain, BilahStatistik, DaftarUnit, KartuBagian, AlbumStiker, PanelMulai, PemberitahuanAplikasi, RingkasanPeta, type ButirPelajaran } from '@base/components/organisms';
import { TataLetakBertab, TataLetakIndukRincian } from '@base/components/templates';
import { allLessons, isGraded, type Course, type CourseUnit, type Lesson } from '@base/entity/course.model';
import { warnaUnit } from '@base/helper/constants/tema.constants';
import { pesan } from '@base/helper/message/id.message';
import { label } from '@base/helper/message/label.message';
import { teksPeringatanSuara } from '@base/helper/message/peringatan-suara.message';
import { tingkatBeta } from '@base/helper/util/tingkat.util';
import { kataIntip } from '@base/helper/util/unit.util';
import { useHalaman, useLangganan, usePemuat, usePwa, useRouter, useSession, useTanya } from '@base/hooks';
import { resolvePeta } from '@resolver/peta.resolver';
import { lulusUjian, ujianTersedia } from '@service/exam.service';
import { tampilkanAjakan } from '@service/placement.service';
import { albumStiker, stikerUntuk } from '@service/stiker.service';
import { entriBuku } from '@service/review.service';
import { kataUlangan } from '@service/vocab-review.service';
import { Fragment, useCallback, useEffect, useMemo, useReducer, useState, type KeyboardEvent } from 'react';
import { PilihBahasa } from './pilih-bahasa.component';
import './peta.page.css';

/** Pelajaran yang sedang dipilih beserta unit dan warnanya. */
interface Pilihan {
  lesson: Lesson;
  unit: CourseUnit;
  warna: string;
}

/** Teks nilai terbaik di kartu ujian. */
function nilaiUjian(terbaik: number | undefined): string {
  if (terbaik === undefined) return pesan('ujian.belumDicoba');
  return pesan(lulusUjian(terbaik) ? 'ujian.nilaiLulus' : 'ujian.nilaiGagal', { n: terbaik });
}

/** Halaman peta: memuat materi dulu (lewat resolver), lalu menggambar isinya. */
export function PetaPage() {
  const session = useSession();
  const course = usePemuat(() => resolvePeta(session), [session]);
  return course ? <PetaIsi course={course} /> : <PenandaMemuat />;
}

/** Isi peta setelah materi siap. */
function PetaIsi({ course }: { course: Course }) {
  const session = useSession();
  const router = useRouter();
  const progress = session.progress;
  const versi = useLangganan(progress);
  const akar = useHalaman<HTMLElement>(pesan('peta.judul'));
  const [dipilih, setDipilih] = useState<Pilihan | null>(null);
  const { tanya, dialog } = useTanya();
  const pwa = usePwa();
  // Daftar suara baru siap beberapa saat setelah halaman dibuka; peringatan digambar ulang setelah itu.
  const [, segarkanSuara] = useReducer((n: number) => n + 1, 0);
  useEffect(() => {
    let hidup = true;
    void session.speech.ready().then(() => { if (hidup) segarkanSuara(); });
    return () => { hidup = false; };
  }, [session]);

  /** Kartu pelajaran menurut id (id tidak dimasukkan ke selector supaya karakter aneh aman). */
  const cariKartu = useCallback((id: string): HTMLElement | null =>
    [...(akar.current?.querySelectorAll<HTMLElement>('[data-pelajaran]') ?? [])].find((k) => k.dataset.pelajaran === id) ?? null, [akar]);

  /** Menggulir ke sebuah pelajaran (bila browser mendukung). */
  const keKartu = useCallback((lesson: Lesson, halus = true): void => {
    const kartu = cariKartu(lesson.id);
    if (kartu && typeof kartu.scrollIntoView === 'function') kartu.scrollIntoView({ block: 'center', behavior: halus ? 'smooth' : 'instant' });
  }, [cariKartu]);

  // Peta dibuka di pelajaran sekarang; untuk pelajar baru yang masih di pelajaran pertama tetap di atas supaya
  // sapaan terlihat. Sesudah tes penempatan peta digulir ke tempat mulai yang baru.
  useEffect(() => {
    const sekarang = progress.currentLesson();
    if (sekarang && (!progress.isNewLearner || sekarang.id !== allLessons(course)[0]?.id)) keKartu(sekarang, false);
  }, []);

  // Panel yang baru dibuka menerima fokus pada judulnya.
  const idDipilih = dipilih?.lesson.id;
  useEffect(() => {
    if (idDipilih) akar.current?.querySelector<HTMLElement>('.peta__detail [data-fokus]')?.focus({ preventScroll: true });
  }, [idDipilih, akar]);

  /** Membuka halaman pelajaran. */
  const main = useCallback((lesson: Lesson): void => router.go(`/pelajaran/${encodeURIComponent(lesson.id)}`), [router]);

  /** Menutup panel mulai dan mengembalikan fokus ke kartu asal. */
  const tutupPanel = (): void => {
    const id = dipilih?.lesson.id;
    setDipilih(null);
    if (id) cariKartu(id)?.focus({ preventScroll: true });
  };

  /** Pelajar melompat ke sebuah pelajaran: tanya dulu, lalu tandai yang sebelumnya dilewati. Mengembalikan true bila jadi. */
  const lompat = async (lesson: Lesson): Promise<boolean> => {
    const jumlah = progress.lessonsToSkip(lesson).length;
    const setuju = await tanya({ judul: pesan('peta.lompat.judul'), pesan: pesan('peta.lompat.isi', { jumlah, judul: label(lesson.title) }), ya: pesan('peta.lompat.ya'), batal: pesan('umum.batal') });
    if (!setuju) return false;
    progress.jump(lesson);
    return true;
  };

  /** "Mulai dari bagian ini": tanya dulu, lalu pelajaran pertama bagian itu menjadi "Sekarang". */
  const mulaiDariBagian = useCallback(async (judul: string, tingkat: string, pertama: Lesson): Promise<void> => {
    const setuju = await tanya({ judul: pesan('peta.mulaiBagian.judul', { bagian: judul }), pesan: pesan('peta.mulaiBagian.isi', { tingkat }), ya: pesan('peta.mulaiBagian.ya') });
    if (setuju) { progress.jump(pertama); keKartu(pertama); }
  }, [tanya, progress, keKartu]);

  const pilih = useCallback((p: Pilihan) => setDipilih(p), []);
  // Jumlah soal buku yang bisa ditampilkan (bahasa dan mode ini).
  const jumlahSalah = useMemo(() => entriBuku(progress.mistakes, course).length, [course, versi, progress]);
  // Kartu ulangan kosakata yang menunggu.
  const jumlahUlang = useMemo(() => progress.vocabWaiting(kataUlangan(course, progress)).length, [course, versi, progress]);
  const pelajarBaru = progress.isNewLearner;

  // Daftar bagian dan unit: dibuat ulang hanya bila kemajuan atau materi berubah, bukan tiap kali panel dibuka.
  const daftar = useMemo(() => {
    let nomorUnit = 0;
    return (
      <>
        <PilihBahasa bahasa={session.language} onPilih={(b) => { if (session.language !== b) { session.setLanguage(b); router.go('/peta'); } }} />
        <PemberitahuanAplikasi {...pwa} pembaruan={false} />
        {tampilkanAjakan(course, progress) ? (
          <KartuPemberitahuan
            ringkas judul={pesan('tes.ajakan.judul')}
            aksi={{ teks: pesan('tes.ajakan.tombol'), onKlik: () => router.go('/tes-penempatan') }}
            onTutup={() => progress.dismissPlacement()} labelTutup={pesan('tes.ajakan.tutup')}
          />
        ) : null}
        <a className="peta__simak" href="#/menyimak">
          <Ikon nama="speaker" ukuran={28} />
          <span><strong>{pesan('simak.judul')}</strong><span className="teks-kedua">{pesan('simak.ajakan')}</span></span>
        </a>
        {session.language === 'mandarin' ? (
          <a className="peta__simak" href="#/nada">
            <Ikon nama="musik" ukuran={28} />
            <span><strong>{pesan('nada.judul')}</strong><span className="teks-kedua">{pesan('nada.ajakan')}</span></span>
          </a>
        ) : null}
        {pelajarBaru ? <div className="sapaan"><Panda ukuran={76} /><p className="judul">{pesan('peta.sapaan')}</p></div> : null}
        {course.sections.map((bagian) => {
          const semua = bagian.units.flatMap((u) => u.lessons);
          const pertama = semua[0];
          const terkunci = pertama ? !progress.isUnlocked(pertama) : false;
          return (
            <Fragment key={bagian.id}>
              <KartuBagian
                judul={label(bagian.title)} tingkat={bagian.level && label(bagian.level)} beta={tingkatBeta(bagian.level)} subjudul={label(bagian.subtitle)}
                selesai={semua.filter((l) => progress.isCompleted(l)).length} total={semua.length}
                hiasan={bagian.zh && session.language !== 'english' ? bagian.zh : undefined}
                onMulaiDariSini={terkunci && bagian.level && pertama ? () => { void mulaiDariBagian(label(bagian.title), label(bagian.level!), pertama); } : undefined}
              />
              {bagian.units.map((unit) => {
                const warna = warnaUnit(nomorUnit++);
                const butir: ButirPelajaran[] = unit.lessons.map((lesson) => ({
                  lesson, status: progress.status(lesson), kata: kataIntip(lesson),
                  stiker: progress.isCompleted(lesson) ? stikerUntuk(progress.posisi(lesson)) : undefined,
                }));
                return (
                  <DaftarUnit
                    key={unit.id} nama={label(unit.title)} zh={unit.zh === label(unit.subtitle) ? undefined : unit.zh} judul={label(unit.subtitle)} warna={warna}
                    selesai={progress.completedCount(unit)} butir={butir} pelajarBaru={pelajarBaru}
                    onPilih={(lesson) => pilih({ lesson, unit, warna })}
                    ujian={ujianTersedia(unit, progress) ? {
                      nilai: nilaiUjian(progress.examBest[unit.id]), lulus: lulusUjian(progress.examBest[unit.id] ?? 0),
                      onBuka: () => router.go(`/ujian/${encodeURIComponent(unit.id)}`),
                    } : undefined}
                    onPanduan={unit.guide && unit.guide.length > 0 ? () => router.go(`/panduan/${encodeURIComponent(unit.id)}`) : undefined}
                  />
                );
              })}
            </Fragment>
          );
        })}
        {progress.currentLesson() ? <p className="peta__penutup">{pesan('peta.penutup')}</p> : null}
      </>
    );
    // `versi` berubah tiap kemajuan berubah; `progress` dibaca langsung di atas.
  }, [course, versi, session, router, pilih, mulaiDariBagian, pelajarBaru, progress, session.tampilan.bahasa, pwa.petunjukPasang, pwa.caraPasang]);

  const sekarang = progress.currentLesson();
  const album = useMemo(() => albumStiker(allLessons(course), (l) => progress.isCompleted(l)), [course, versi, progress]);
  const sempit = window.matchMedia?.('(max-width: 899px)').matches ?? true;
  const lembarTerbuka = dipilih !== null;

  return (
    <TataLetakBertab aktif="belajar" bahasa={session.language}>
      <TataLetakIndukRincian
        akarRef={akar}
        judul={<h1 className="sr-saja" tabIndex={-1}>{pesan('peta.judul')}</h1>}
        kepala={(
          <>
            <BilahStatistik language={progress.language} todayXP={progress.todayXP} dailyGoal={progress.dailyGoal} streak={progress.displayStreak} xp={progress.xp} />
            <PemberitahuanAplikasi {...pwa} petunjukPasang={false} />
            {session.voiceMissing ? <Peringatan>{teksPeringatanSuara(session.language, session.speech.supported)}</Peringatan> : null}
          </>
        )}
        daftar={daftar}
        bawah={<BilahMain ulang={{ jumlah: jumlahUlang, onBuka: () => router.go('/ulangan') }} buku={{ jumlah: jumlahSalah, onBuka: () => router.go('/buku') }} judulSekarang={sekarang ? label(sekarang.title) : null} onMain={() => { if (sekarang) main(sekarang); }} onKeSekarang={() => { if (sekarang) keKartu(sekarang); }} />}
        rincian={dipilih ? (
          <PanelMulai
            judul={label(dipilih.lesson.title)} subjudul={label(dipilih.lesson.subtitle)} ikon={dipilih.lesson.icon}
            unit={`${label(dipilih.unit.title)} · ${label(dipilih.unit.subtitle)}`} warna={dipilih.warna}
            jumlahSoal={dipilih.lesson.exercises.filter(isGraded).length}
            terbuka={progress.isUnlocked(dipilih.lesson)} selesai={progress.isCompleted(dipilih.lesson)} kali={progress.timesCompleted(dipilih.lesson)}
            dilewati={progress.isUnlocked(dipilih.lesson) ? 0 : progress.lessonsToSkip(dipilih.lesson).length}
            onMulai={() => main(dipilih.lesson)}
            onLompat={() => { const l = dipilih.lesson; void lompat(l).then((jadi) => { if (jadi) main(l); }); }}
            onTutup={tutupPanel}
          />
        ) : <RingkasanPeta judul={sekarang ? label(sekarang.title) : null} onLanjut={() => { if (sekarang) main(sekarang); }}><AlbumStiker album={album} /></RingkasanPeta>}
        lembarTerbuka={lembarTerbuka}
        // Di layar sempit panel menutupi peta, jadi pembaca layar diberi tahu bahwa ia kotak dialog.
        rincianModal={lembarTerbuka && sempit}
        onTutupLembar={tutupPanel}
        onKeyDown={(e: KeyboardEvent) => { if (e.key === 'Escape' && dipilih) tutupPanel(); }}
      >
        {dialog ? <KotakTanya {...dialog} /> : null}
      </TataLetakIndukRincian>
    </TataLetakBertab>
  );
}
