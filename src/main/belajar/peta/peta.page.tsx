// Halaman Belajar, tiga tingkatan dalam satu komponen: beranda (lanjutkan pelajaran, latihan tambahan, daftar tingkat),
// satu tingkat (`/peta/:bagian`, daftar unit di "tempat" hewan tuan rumahnya), dan satu unit (`/unit/:unit`, daftar
// pelajaran). Di layar lebar (>= 900 px) daftar di kiri dan panel mulai di kanan; di layar sempit panel menjadi
// lembar bawah. Aturan data ada di `ProgressStore`; halaman ini hanya menyusun tampilan.
import { BatangKemajuan, Ikon, Kartu, PanggungDesa, Peringatan, PenandaMemuat, Tombol, TokohDesa } from '@base/components/atoms';
import { KartuPemberitahuan, KotakTanya, PilihBahasa } from '@base/components/molecules';
import { DaftarUnit, KartuBagian, AlbumStiker, PanelMulai, PemberitahuanAplikasi, RingkasanPeta, type ButirPelajaran } from '@base/components/organisms';
import { TataLetakBertab, TataLetakIndukRincian } from '@base/components/templates';
import { allLessons, isGraded, type Course, type CourseUnit, type Lesson } from '@base/entity/course.model';
import { TUAN_RUMAH, tuanRumah } from '../warga.constant';
import { pesan } from '@base/helper/message/id.message';
import { label } from '@base/helper/message/label.message';
import { teksPeringatanSuara } from '@base/helper/message/peringatan-suara.message';
import { tingkatBeta } from '@base/helper/util/tingkat.util';
import { kataContoh, kataIntip } from '@base/helper/util/unit.util';
import { useHalaman, useLangganan, usePemuat, usePwa, useRouter, useSession, useTanya } from '@base/hooks';
import { resolvePeta } from '@resolver/peta.resolver';
import { lulusUjian, ujianTersedia } from '@service/exam.service';
import { tampilkanAjakan } from '@service/placement.service';
import { albumStiker, stikerUntuk } from '@service/stiker.service';
import { entriBuku } from '@service/review.service';
import { kataUlangan } from '@service/vocab-review.service';
import { useCallback, useEffect, useMemo, useReducer, useState, type KeyboardEvent } from 'react';
import './peta.page.css';

/** Judul bagian tanpa nomor urutnya ("Bagian 2 · "), seperti di desain. */
const judulBagian = (judul: string): string => label(judul).replace(/^\S+ \d+ · /, '');

/** Teks nilai terbaik di kartu ujian. */
function nilaiUjian(terbaik: number | undefined): string {
  if (terbaik === undefined) return pesan('ujian.belumDicoba');
  return pesan(lulusUjian(terbaik) ? 'ujian.nilaiLulus' : 'ujian.nilaiGagal', { n: terbaik });
}

/** Halaman peta: memuat materi dulu (lewat resolver), lalu menggambar isinya. */
export function PetaPage(props: { bagian?: string; unit?: string }) {
  const session = useSession();
  const course = usePemuat(() => resolvePeta(session), [session]);
  return course ? <PetaIsi course={course} {...props} /> : <PenandaMemuat />;
}

/** Isi peta setelah materi siap. */
function PetaIsi({ course, bagian: idBagian, unit: idUnit }: { course: Course; bagian?: string; unit?: string }) {
  const session = useSession();
  const router = useRouter();
  const progress = session.progress;
  const versi = useLangganan(progress);
  const semuaUnit = course.sections.flatMap((s) => s.units);
  const unit = semuaUnit.find((u) => u.id === idUnit);
  const bagian = course.sections.find((s) => (unit ? s.units.includes(unit) : s.id === idBagian));
  const akar = useHalaman<HTMLElement>(unit ? label(unit.subtitle) : bagian ? label(bagian.title) : pesan('peta.judul'));
  const [dipilih, setDipilih] = useState<Lesson | null>(null);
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
  const keKartu = useCallback((lesson: Lesson): void => {
    const kartu = cariKartu(lesson.id);
    if (kartu && typeof kartu.scrollIntoView === 'function') kartu.scrollIntoView({ block: 'center', behavior: 'instant' });
  }, [cariKartu]);

  // Daftar pelajaran sebuah unit dibuka di pelajaran sekarang.
  useEffect(() => {
    const sekarang = progress.currentLesson();
    if (unit && sekarang && sekarang.id !== unit.lessons[0]?.id) keKartu(sekarang);
  }, []);

  // Panel yang baru dibuka menerima fokus pada judulnya.
  const idDipilih = dipilih?.id;
  useEffect(() => {
    if (idDipilih) akar.current?.querySelector<HTMLElement>('.peta__detail [data-fokus]')?.focus({ preventScroll: true });
  }, [idDipilih, akar]);

  /** Membuka halaman pelajaran. */
  const main = useCallback((lesson: Lesson): void => router.go(`/pelajaran/${encodeURIComponent(lesson.id)}`), [router]);

  /** Menutup panel mulai dan mengembalikan fokus ke kartu asal. */
  const tutupPanel = (): void => {
    const id = dipilih?.id;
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
    if (setuju) progress.jump(pertama);
  }, [tanya, progress]);

  // Jumlah soal buku yang bisa ditampilkan (bahasa dan mode ini).
  const jumlahSalah = useMemo(() => entriBuku(progress.mistakes, course).length, [course, versi, progress]);
  // Kartu ulangan kosakata yang menunggu.
  const jumlahUlang = useMemo(() => progress.vocabWaiting(kataUlangan(course, progress)).length, [course, versi, progress]);

  const sekarang = progress.currentLesson();
  const unitSekarang = sekarang && semuaUnit.find((u) => u.lessons.some((l) => l.id === sekarang.id));
  const selesaiDari = (semua: Lesson[]): number => semua.filter((l) => progress.isCompleted(l)).length;

  /** Beranda: lanjutkan, latihan tambahan, dan daftar tingkat. */
  const beranda = () => (
    <>
      <div className="kepala-gambar">
        <PanggungDesa tempat="taman" tinggi={200} kelas="panggung-desa--beranda">
          <TokohDesa nama="kura" ukuran={72} tunda={1} /><TokohDesa nama="kucing" ukuran={84} /><TokohDesa nama="monyet" ukuran={74} tunda={2} />
        </PanggungDesa>
        <div className="atas">
          <span className="pil pil--judul" aria-hidden="true">{pesan('nav.belajar')}</span>
          <PilihBahasa bahasa={session.language} onPilih={(b) => { if (session.language !== b) { session.setLanguage(b); router.go('/peta'); } }} />
        </div>
      </div>
      <div className="lembar">
      <p className="beranda__angka"><span>{pesan('belajar.hariIni', { n: progress.todayXP, target: progress.dailyGoal })}</span><span>{pesan('belajar.beruntun', { n: progress.displayStreak })}</span></p>
      {tampilkanAjakan(course, progress) ? (
        <KartuPemberitahuan
          ringkas judul={pesan('tes.ajakan.judul')}
          aksi={{ teks: pesan('tes.ajakan.tombol'), onKlik: () => router.go('/tes-penempatan') }}
          onTutup={() => progress.dismissPlacement()} labelTutup={pesan('tes.ajakan.tutup')}
        />
      ) : null}
      {progress.isNewLearner ? <div className="sapaan"><TokohDesa nama="panda" ukuran={77} /><p className="judul">{pesan('peta.sapaan')}</p></div> : null}
      {sekarang && unitSekarang ? (
        <Kartu kelas="lanjut">
          <span className="lanjut__huruf pajang" aria-hidden="true">{unitSekarang.zh?.slice(0, 2)}</span>
          <span className="lanjut__teks"><strong>{label(sekarang.title)}</strong><span className="teks-kedua">{`${label(unitSekarang.title)} · ${label(unitSekarang.subtitle)}`}</span></span>
          <Tombol kelas="lanjut__tombol" label={pesan('belajar.lanjutkan.aria', { judul: label(sekarang.title) })} onKlik={() => main(sekarang)}>{pesan('belajar.lanjutkan')}</Tombol>
        </Kartu>
      ) : (
        <Kartu kelas="lanjut lanjut--selesai"><TokohDesa nama="panda" ukuran={62} />{pesan('peta.semuaSelesai')}</Kartu>
      )}
      <section className="tambahan" aria-label={pesan('belajar.tambahan')}>
        <h2 className="judul">{pesan('belajar.tambahan')}</h2>
        <div className="tambahan__baris">
          <a className="pintas" href="#/menyimak"><span className="pintas__ikon"><Ikon nama="speaker" /></span>{pesan('simak.judul')}</a>
          {session.language === 'mandarin' ? <a className="pintas" href="#/nada"><span className="pintas__ikon"><Ikon nama="musik" /></span>{pesan('belajar.nada')}</a> : null}
          {jumlahUlang > 0 ? (
            <button type="button" className="pintas" aria-label={pesan('kosakata.tombol', { n: jumlahUlang })} onClick={() => router.go('/ulangan')}>
              <span className="pintas__ikon"><Ikon nama="tumpuk" /></span>{pesan('belajar.ulang', { n: jumlahUlang })}
            </button>
          ) : null}
          <button type="button" className="pintas" aria-label={jumlahSalah > 0 ? pesan('buku.tombol.aria', { n: jumlahSalah }) : pesan('buku.judul')} onClick={() => router.go('/buku')}>
            <span className="pintas__ikon"><Ikon nama="awas" /></span>{jumlahSalah > 0 ? pesan('belajar.salah', { n: jumlahSalah }) : pesan('buku.tombol')}
          </button>
        </div>
      </section>
      <ul className="tingkat">
        {course.sections.map((s, i) => {
          const semua = s.units.flatMap((u) => u.lessons);
          const tuan = TUAN_RUMAH[i % TUAN_RUMAH.length]!;
          const terkunci = semua[0] ? !progress.isUnlocked(semua[0]) : false;
          return (
            <li key={s.id}>
              <a className="tingkat__baris" href={`#/peta/${encodeURIComponent(s.id)}`} data-terkunci={terkunci ? 'ya' : undefined}>
                <span className="tingkat__foto" style={{ background: tuan.warna }}><TokohDesa nama={tuan.tokoh} ukuran={46} /></span>
                <span className="tingkat__teks">
                  <strong>{judulBagian(s.title)}{tingkatBeta(s.level) ? <span className="tingkat__beta">{pesan('peta.beta')}</span> : null}</strong>
                  <span className="teks-kedua">{pesan('belajar.tingkat.ket', { tempat: pesan(tuan.tempat), selesai: selesaiDari(semua), total: semua.length })}</span>
                  {terkunci ? null : <BatangKemajuan nilai={semua.length === 0 ? 0 : selesaiDari(semua) / semua.length} label={pesan('peta.kemajuanBagian', { bagian: label(s.title) })} />}
                </span>
                <span className="tingkat__panah"><Ikon nama={terkunci ? 'kunci' : 'kembali'} ukuran={20} /></span>
              </a>
            </li>
          );
        })}
      </ul>
      <PemberitahuanAplikasi {...pwa} pembaruan={false} />
      {sekarang ? <p className="peta__penutup">{pesan('peta.penutup')}</p> : null}
      </div>
    </>
  );

  /** Satu tingkat: tempat tuan rumah dan daftar unitnya. */
  const tingkat = (s: Course['sections'][number]) => {
    const semua = s.units.flatMap((u) => u.lessons);
    const pertama = semua[0];
    const terkunci = pertama ? !progress.isUnlocked(pertama) : false;
    const tuan = TUAN_RUMAH[course.sections.indexOf(s) % TUAN_RUMAH.length]!;
    return (
      <>
        <div className="kepala-gambar">
          <PanggungDesa tempat={tuan.latar} tinggi={290} kelas="panggung-desa--tingkat"><TokohDesa nama={tuan.tokoh} ukuran={150} /></PanggungDesa>
          <div className="atas">
            <a className="bulat belajar__kembali" href="#/peta" aria-label={pesan('nav.belajar')}><Ikon nama="kembali" ukuran={20} /></a>
            <span className="pil">{pesan(tuan.tempat)}</span>
          </div>
        </div>
        <div className="lembar">
        <KartuBagian
          judul={judulBagian(s.title)} tingkat={s.level && label(s.level)} beta={tingkatBeta(s.level)} subjudul={label(s.subtitle)}
          onMulaiDariSini={terkunci && s.level && pertama ? () => { void mulaiDariBagian(label(s.title), label(s.level!), pertama); } : undefined}
        />
        <ul className="tingkat">
          {s.units.map((u, i) => {
            const n = progress.completedCount(u);
            const kunci = u.lessons[0] ? !progress.isUnlocked(u.lessons[0]) : false;
            return (
              <li key={u.id}>
                <a className="tingkat__baris" href={`#/unit/${encodeURIComponent(u.id)}`} data-unit={u.id} data-terkunci={kunci ? 'ya' : undefined}>
                  <span className="tingkat__foto tingkat__foto--huruf pajang" aria-hidden="true">{u.zh?.slice(0, 2) || i + 1}</span>
                  <span className="tingkat__teks">
                    <strong>{label(u.subtitle)}</strong>
                    <span className="teks-kedua">{`${label(u.title)} · ${pesan('peta.unit.jumlah', { selesai: n, total: u.lessons.length })}`}</span>
                    {kunci ? null : <BatangKemajuan nilai={u.lessons.length === 0 ? 0 : n / u.lessons.length} label={pesan('peta.kemajuanBagian', { bagian: label(u.title) })} />}
                  </span>
                  <span className="tingkat__panah"><Ikon nama={kunci ? 'kunci' : 'kembali'} ukuran={20} /></span>
                </a>
              </li>
            );
          })}
        </ul>
        </div>
      </>
    );
  };

  /** Satu unit: pelajarannya. */
  const daftarPelajaran = (u: CourseUnit) => {
    const butir: ButirPelajaran[] = u.lessons.map((lesson) => ({
      lesson, status: progress.status(lesson), kata: kataIntip(lesson),
      stiker: progress.isCompleted(lesson) ? stikerUntuk(progress.posisi(lesson)) : undefined,
    }));
    return (
      <DaftarUnit
        nama={label(u.title)} zh={u.zh === label(u.subtitle) ? undefined : u.zh} judul={label(u.subtitle)}
        kembali={bagian ? <a className="bulat belajar__kembali" href={`#/peta/${encodeURIComponent(bagian.id)}`} aria-label={label(bagian.title)}><Ikon nama="kembali" ukuran={20} /></a> : null}
        selesai={progress.completedCount(u)} butir={butir}
        onPilih={setDipilih}
        ujian={ujianTersedia(u, progress) ? {
          nilai: nilaiUjian(progress.examBest[u.id]), lulus: lulusUjian(progress.examBest[u.id] ?? 0),
          onBuka: () => router.go(`/ujian/${encodeURIComponent(u.id)}`),
        } : undefined}
        onPanduan={u.guide && u.guide.length > 0 ? () => router.go(`/panduan/${encodeURIComponent(u.id)}`) : undefined}
      />
    );
  };

  const album = useMemo(() => albumStiker(allLessons(course), (l) => progress.isCompleted(l)), [course, versi, progress]);
  const sempit = window.matchMedia?.('(max-width: 899px)').matches ?? true;
  const lembarTerbuka = dipilih !== null;

  return (
    <TataLetakBertab aktif="belajar" bahasa={session.language}>
      <TataLetakIndukRincian
        akarRef={akar}
        judul={<h1 className="sr-saja" tabIndex={-1}>{unit ? label(unit.subtitle) : bagian ? label(bagian.title) : pesan('peta.judul')}</h1>}
        kepala={(
          <>
            <PemberitahuanAplikasi {...pwa} petunjukPasang={false} />
            {session.voiceMissing ? <Peringatan>{teksPeringatanSuara(session.language, session.speech.supported)}</Peringatan> : null}
          </>
        )}
        daftar={unit ? daftarPelajaran(unit) : bagian ? tingkat(bagian) : beranda()}
        bawah={unit && sekarang && unitSekarang?.id === unit.id ? (
          <div className="belajar__bawah"><Tombol label={pesan('belajar.lanjutkan.aria', { judul: label(sekarang.title) })} onKlik={() => main(sekarang)}>{pesan('belajar.lanjutkan')}</Tombol></div>
        ) : null}
        rincian={dipilih ? (
          <PanelMulai
            judul={label(dipilih.title)} subjudul={label(dipilih.subtitle)} tokoh={tuanRumah(course, dipilih).tokoh}
            kata={kataContoh(dipilih, 3)}
            jumlahSoal={dipilih.exercises.filter(isGraded).length}
            terbuka={progress.isUnlocked(dipilih)} selesai={progress.isCompleted(dipilih)} kali={progress.timesCompleted(dipilih)}
            dilewati={progress.isUnlocked(dipilih) ? 0 : progress.lessonsToSkip(dipilih).length}
            onMulai={() => main(dipilih)}
            onLompat={() => { const l = dipilih; void lompat(l).then((jadi) => { if (jadi) main(l); }); }}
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
