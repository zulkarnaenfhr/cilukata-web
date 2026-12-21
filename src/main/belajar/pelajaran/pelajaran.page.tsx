// Halaman pelajaran: menampilkan soal satu per satu, tombol Periksa/Lanjut, umpan balik, lalu hasil.
// Aturan jalannya sesi (ulang soal salah, XP, simpan) ada di `LessonRun`; halaman ini hanya menampilkan dan meneruskan.
// Padanan `LessonView` di iOS.
import { PenandaMemuat, Tombol, Toast } from '@base/components/atoms';
import { KotakTanya, KepalaPelajaran, TombolLewati } from '@base/components/molecules';
import { PanelUmpan } from '@base/components/organisms';
import { BawahPelajaran, IsiPelajaran, TataLetakPelajaran, TataLetakSatuKolom } from '@base/components/templates';
import { isGraded, type Exercise, type Lesson } from '@base/entity/course.model';
import { pesan } from '@base/helper/message/id.message';
import { teksPeringatanSuara } from '@base/helper/message/peringatan-suara.message';
import { useHalaman, usePemuat, useRouter, useSession, useTanya } from '@base/hooks';
import { resolvePelajaran } from '@resolver/pelajaran.resolver';
import { LessonRun } from '@service/lesson-run.service';
import { useEffect, useRef, useState } from 'react';
import { HasilPage, type BahanHasil } from '../hasil/hasil.page';
import './pelajaran.page.css';
import { SoalView } from './soal/soal-view.component';
import { DRAF_KOSONG, type Draf } from './soal/soal.model';

/** Halaman pelajaran `lessonId`: memuat dulu (lewat resolver), lalu menjalankan sesi. */
export function PelajaranPage({ lessonId }: { lessonId: string }) {
  const session = useSession();
  const data = usePemuat(() => resolvePelajaran(session, lessonId), [session, lessonId]);
  if (!data) return <PenandaMemuat />;
  if (data.status === 'siap') return <PelajaranIsi lesson={data.lesson} />;
  return <PesanPelajaran terkunci={data.status === 'terkunci'} />;
}

/** Layar sederhana dengan satu pesan dan tombol kembali ke peta. */
function PesanPelajaran({ terkunci }: { terkunci: boolean }) {
  const router = useRouter();
  const judul = pesan(terkunci ? 'pelajaran.terkunci.judul' : 'pelajaran.tidakAda.judul');
  const akar = useHalaman<HTMLElement>(judul);
  return (
    <TataLetakSatuKolom tengah akarRef={akar}>
      <h1 tabIndex={-1}>{judul}</h1>
      <p>{pesan(terkunci ? 'pelajaran.terkunci.isi' : 'pelajaran.tidakAda.isi')}</p>
      <Tombol onKlik={() => router.go('/peta')}>{pesan('umum.kePeta')}</Tombol>
    </TataLetakSatuKolom>
  );
}

/** Hasil pemeriksaan satu jawaban, untuk panel umpan balik. */
interface Umpan {
  benar: boolean;
  akanUlang: boolean;
  jawaban: string;
  penjelasan?: string;
}

/** Pesan singkat yang hilang sendiri; `nomor` membedakan pesan yang sama yang muncul lagi. */
interface PesanSingkat {
  teks: string;
  nomor: number;
}

/** Isi pelajaran setelah dimuat. */
function PelajaranIsi({ lesson }: { lesson: Lesson }) {
  const session = useSession();
  const router = useRouter();
  const progress = session.progress;
  const akar = useHalaman<HTMLElement>(lesson.title);
  const isiRef = useRef<HTMLDivElement>(null);
  const { tanya, dialog } = useTanya();

  // Satu sesi untuk seumur halaman ini. Waktu mulai dicatat sekali untuk lama pelajaran.
  const [mulaiMs] = useState(() => session.now());
  const [run] = useState(() => new LessonRun(lesson.exercises, progress.isCompleted(lesson), session.listeningOff, session.speakingOff));
  /** Naik tiap soal berganti; dipakai sebagai kunci supaya tiap soal dibuat baru (acak dan keadaannya mulai dari awal). */
  const [langkah, setLangkah] = useState(0);
  const [kemajuan, setKemajuan] = useState(0);
  const [draf, setDraf] = useState<Draf>(DRAF_KOSONG);
  const [umpan, setUmpan] = useState<Umpan | null>(null);
  const [hasil, setHasil] = useState<BahanHasil | null>(null);
  const [toast, setToast] = useState<PesanSingkat | null>(null);
  const sudahSelesai = useRef(false);

  /** Memunculkan pesan singkat. */
  const tampilToast = (teks: string): void => setToast((t) => ({ teks, nomor: (t?.nomor ?? 0) + 1 }));
  useEffect(() => {
    if (!toast) return;
    const id = window.setTimeout(() => setToast(null), 3200);
    return () => window.clearTimeout(id);
  }, [toast]);

  // Bacaan dihentikan saat halaman ditinggalkan.
  useEffect(() => () => session.speech.stop(), [session]);

  // Sekali per kunjungan: pelajar diberi tahu mengapa soal dengar berubah menjadi soal baca.
  useEffect(() => {
    if (session.voiceMissing && !session.voiceWarningShown) {
      session.voiceWarningShown = true;
      tampilToast(teksPeringatanSuara(session.language, session.speech.supported));
    }
  }, []);

  /** Layar hasil; kemajuan disimpan di sini (sekali) supaya tidak hilang bila pelajar menutup peramban. */
  const selesai = (): void => {
    if (sudahSelesai.current) return;
    sudahSelesai.current = true;
    session.speech.stop();
    if (run.countsForStreak) progress.recordStudy();
    run.save(lesson, progress);
    // Sudah ada kemajuan yang layak dijaga: minta browser tidak menghapus data situs ini (hasilnya tidak dipakai di sini).
    void session.requestPersistence();
    session.sound.play('complete');
    const detik = (session.now() - mulaiMs) / 1000;
    setHasil({ xp: run.earnedXP, ketepatan: run.accuracy, detik, sempurna: run.mistakes === 0, onLanjut: () => router.go('/peta') });
  };

  // Pelajaran tanpa soal sama sekali langsung selesai.
  useEffect(() => { if (!run.current) selesai(); }, []);

  /** Menampilkan soal sekarang dan tombol bawahnya; bila sesi selesai, menampilkan hasil. */
  const tampilkan = (): void => {
    setUmpan(null);
    setDraf(DRAF_KOSONG);
    if (!run.current) { selesai(); return; }
    setKemajuan(run.progress);
    setLangkah((n) => n + 1);
  };

  // Soal baru: isi digulir ke atas dan fokus pembaca layar mendarat di petunjuknya.
  useEffect(() => {
    if (isiRef.current) isiRef.current.scrollTop = 0;
    isiRef.current?.querySelector<HTMLElement>('[data-fokus]')?.focus({ preventScroll: true });
  }, [langkah]);

  // Panel umpan balik muncul: fokus ke judulnya supaya pembaca layar langsung membacakan hasilnya.
  useEffect(() => {
    if (umpan) akar.current?.querySelector<HTMLElement>('.umpan [data-fokus]')?.focus({ preventScroll: true });
  }, [umpan, akar]);

  /** Menutup pelajaran dengan konfirmasi. */
  const keluar = async (): Promise<void> => {
    const ya = await tanya({ judul: pesan('pelajaran.keluar.judul'), pesan: pesan('pelajaran.keluar.isi'), ya: pesan('pelajaran.keluar.ya'), batal: pesan('pelajaran.keluar.batal'), berbahaya: true });
    if (ya) { session.speech.stop(); router.go('/peta'); }
  };

  /** Pelajar tidak bisa mendengar atau berbicara: ubah atau lewati soal ini dan sisanya. */
  const lewati = (jenis: 'dengar' | 'bicara'): void => {
    session.speech.stop();
    if (jenis === 'dengar') session.userListeningOff = true; else session.userSpeakingOff = true;
    tampilToast(pesan(jenis === 'dengar' ? 'pelajaran.toast.dengar' : 'pelajaran.toast.bicara'));
    run.skip(session.listeningOff, session.speakingOff);
    tampilkan();
  };

  /** Mikrofon tidak bisa dipakai (izin ditolak): soal bicara dilewati tanpa merugikan skor, sisanya ikut menyesuaikan. */
  const lewatiKarenaMik = (): void => {
    session.speech.stop();
    tampilToast(pesan('bicara.ditolak'));
    run.skip(session.listeningOff, session.speakingOff);
    tampilkan();
  };

  /** Memeriksa jawaban dan menampilkan umpan balik. */
  const periksa = (soal: Exercise): void => {
    if (umpan) return;
    const akanUlang = run.willRetry;
    run.answer(draf.benar, progress);
    session.sound.play(draf.benar ? 'correct' : 'wrong');
    setUmpan({ benar: draf.benar, akanUlang, jawaban: draf.jawabanBenar, penjelasan: soal.explanation });
  };

  /** Pindah ke soal berikutnya (atau hasil). */
  const lanjut = (): void => {
    session.speech.stop();
    run.advance();
    tampilkan();
  };

  if (hasil) return <TataLetakPelajaran akarRef={akar}><HasilPage {...hasil} /></TataLetakPelajaran>;

  const soal = run.current;
  // Pasangkan dan kartu tanpa nilai langsung "Lanjut"; soal bernilai lain memakai "Periksa".
  const langsung = !soal || soal.type === 'match' || !isGraded(soal);
  const tekanUtama = (): void => {
    if (!soal) return;
    if (!langsung) { periksa(soal); return; }
    session.speech.stop();
    if (soal.type === 'match') { run.answer(true); session.sound.play('correct'); }
    lanjut();
  };

  return (
    <TataLetakPelajaran akarRef={akar}>
      <h1 className="sr-saja">{pesan('pelajaran.judulSr', { judul: lesson.title })}</h1>
      <KepalaPelajaran nilai={kemajuan} onTutup={() => { void keluar(); }} />
      <IsiPelajaran isiRef={isiRef}>
        {soal ? <SoalView key={langkah} soal={soal} session={session} ubahDraf={setDraf} diperiksa={umpan !== null} lewatiBicara={lewatiKarenaMik} /> : null}
      </IsiPelajaran>
      <BawahPelajaran umpan={umpan !== null}>
        {umpan ? (
          <PanelUmpan {...umpan} acak={session.random} onLanjut={lanjut} />
        ) : (
          <>
            {soal?.type === 'listen' ? <TombolLewati teks={pesan('pelajaran.lewati.dengar')} ikon="speakerMati" onKlik={() => lewati('dengar')} /> : null}
            {soal?.type === 'speak' ? <TombolLewati teks={pesan('pelajaran.lewati.bicara')} ikon="mikMati" onKlik={() => lewati('bicara')} /> : null}
            <Tombol disabled={!draf.siap} onKlik={tekanUtama}>{pesan(langsung ? 'pelajaran.lanjut' : 'pelajaran.periksa')}</Tombol>
          </>
        )}
      </BawahPelajaran>
      <Toast teks={toast?.teks ?? ''} />
      {dialog ? <KotakTanya {...dialog} /> : null}
    </TataLetakPelajaran>
  );
}
