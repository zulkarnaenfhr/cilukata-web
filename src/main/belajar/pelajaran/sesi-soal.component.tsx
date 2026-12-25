// Jalannya soal satu per satu: tombol Periksa/Lanjut, umpan balik, lalu hasil. Dipakai pelajaran, latihan buku
// kesalahan, pemanasan, ujian akhir unit, dan tes penempatan. Aturan sesi (ulang soal salah, XP, simpan) ada di
// `LessonRun`; komponen ini hanya menampilkan dan meneruskan. Padanan `LessonView` di iOS.
import { PanggungDesa, Toast, TokohDesa, Tombol } from '@base/components/atoms';
import { KotakTanya, KepalaPelajaran, TombolLewati } from '@base/components/molecules';
import { PanelUmpan } from '@base/components/organisms';
import { BawahPelajaran, IsiPelajaran, TataLetakPelajaran } from '@base/components/templates';
import { isGraded, type Exercise, type Lesson } from '@base/entity/course.model';
import type { TuanRumah } from '../warga.constant';
import { pesan, type KunciPesan } from '@base/helper/message/id.message';
import { teksPeringatanSuara } from '@base/helper/message/peringatan-suara.message';
import { useHalaman, useRouter, useSession, useTanya } from '@base/hooks';
import { LessonRun, type SessionKind } from '@service/lesson-run.service';
import { useEffect, useRef, useState } from 'react';
import { stikerUntuk } from '@service/stiker.service';
import { HasilPage, type BahanHasil } from '../hasil/hasil.page';
import './pelajaran.page.css';
import { SoalView } from './soal/soal-view.component';
import { DRAF_KOSONG, type Draf } from './soal/soal.model';

/** Peringatan saat menutup sesi di tengah jalan, menurut jenisnya. */
const PESAN_KELUAR: Record<SessionKind, KunciPesan> = {
  lesson: 'pelajaran.keluar.isi', review: 'sesi.keluar.review', warmup: 'sesi.keluar.review', exam: 'sesi.keluar.exam', placement: 'sesi.keluar.placement',
};

/** Bahan satu sesi. */
export interface PropsSesiSoal {
  kind: SessionKind;
  /** Soal yang sudah disaring; hanya pelajaran yang boleh kosong. */
  soal: readonly Exercise[];
  /** Pengganti soal ujian dan tes yang terbuang. */
  cadangan?: readonly Exercise[];
  /** Hanya untuk sesi pelajaran. */
  lesson?: Lesson;
  /** Hewan dan tempat di atas soal; tanpa ini dipakai panda di pustaka. */
  tuan?: Pick<TuanRumah, 'tokoh' | 'latar'> & Partial<Pick<TuanRumah, 'tempat'>>;
  /** Judul tab dan judul untuk pembaca layar. */
  judul: string;
  /** Sesi ditutup: keluar di tengah, "Lewati" pemanasan, atau "Lanjut" di layar hasil. */
  onTutup: () => void;
  /** Dipanggil saat sesi tanpa layar hasil (pemanasan, ujian, tes) selesai. */
  onSelesai?: (run: LessonRun) => void;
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

/** Satu sesi soal. */
export function SesiSoal({ kind, soal: daftar, cadangan, lesson, judul, onTutup, onSelesai, tuan = { tokoh: 'panda', latar: 'pustaka' } }: PropsSesiSoal) {
  const session = useSession();
  const progress = session.progress;
  const akar = useHalaman<HTMLElement>(judul);
  const isiRef = useRef<HTMLDivElement>(null);
  const { tanya, dialog } = useTanya();

  // Satu sesi untuk seumur halaman ini. Waktu mulai dicatat sekali untuk lama pelajaran.
  const [mulaiMs] = useState(() => session.now());
  const [run] = useState(() => new LessonRun(daftar, lesson ? progress.isCompleted(lesson) : false, session.listeningOff, session.speakingOff, kind, cadangan));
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

  /** Sesi habis. Kemajuan disimpan di sini (sekali) supaya tidak hilang bila pelajar menutup peramban. */
  const selesai = (): void => {
    if (sudahSelesai.current) return;
    sudahSelesai.current = true;
    session.speech.stop();
    if (run.countsForStreak) progress.recordStudy();
    if (kind !== 'lesson' && kind !== 'review') { onSelesai?.(run); return; }
    // Stiker hanya untuk pertama kali selesai, jadi dicatat sebelum disimpan.
    const belumPernah = lesson ? !progress.isCompleted(lesson) : false;
    if (lesson) run.save(lesson, progress);
    const stiker = lesson && belumPernah && progress.isCompleted(lesson) ? stikerUntuk(progress.posisi(lesson)) : undefined;
    // Sudah ada kemajuan yang layak dijaga: minta browser tidak menghapus data situs ini (hasilnya tidak dipakai di sini).
    void session.requestPersistence();
    session.sound.play('complete');
    const detik = (session.now() - mulaiMs) / 1000;
    setHasil({ xp: lesson ? run.earnedXP : null, ketepatan: run.accuracy, detik, sempurna: run.mistakes === 0, latihan: kind === 'review', stiker, tuan, onLanjut: onTutup });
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
    const isi = isiRef.current;
    if (!isi) return;
    // Soal baru langsung mulai dari atas, tanpa animasi gulir.
    if (typeof isi.scrollTo === 'function') isi.scrollTo({ top: 0, behavior: 'instant' });
    else isi.scrollTop = 0;
    isi.querySelector<HTMLElement>('[data-fokus]')?.focus({ preventScroll: true });
  }, [langkah]);

  // Panel umpan balik muncul: fokus ke judulnya supaya pembaca layar langsung membacakan hasilnya.
  useEffect(() => {
    if (umpan) akar.current?.querySelector<HTMLElement>('.umpan [data-fokus]')?.focus({ preventScroll: true });
  }, [umpan, akar]);

  /** Bertanya dulu sebelum meninggalkan sesi; `pergi` dijalankan bila disetujui. */
  const keluar = async (pergi: () => void): Promise<void> => {
    const ya = await tanya({ judul: pesan('pelajaran.keluar.judul'), pesan: pesan(PESAN_KELUAR[kind]), ya: pesan('pelajaran.keluar.ya'), batal: pesan('pelajaran.keluar.batal'), berbahaya: true });
    if (ya) { session.speech.stop(); pergi(); }
  };

  // Selama soal berjalan, "kembali" di browser (dan menutup tab) tidak langsung membuang jawaban.
  const { jaga } = useRouter();
  const berjalan = hasil === null;
  useEffect(() => {
    if (berjalan) return jaga((teruskan) => { void keluar(teruskan); });
  }, [berjalan, jaga]);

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
      <h1 className="sr-saja">{kind === 'lesson' ? pesan('pelajaran.judulSr', { judul }) : judul}</h1>
      <div className="pel__panggung">
        <PanggungDesa tempat={tuan.latar} tinggi={380} kelas="panggung-desa--soal" reaksi={umpan ? (umpan.benar ? 'senang' : 'bingung') : undefined}>
          <TokohDesa nama={tuan.tokoh} ukuran={200} bicara={umpan?.benar === true || soal?.type === 'listen'} />
        </PanggungDesa>
        <KepalaPelajaran
          nilai={kemajuan} langkah={run.counter} onTutup={() => { void keluar(onTutup); }}
          onLewati={kind === 'warmup' ? () => { session.speech.stop(); onTutup(); } : undefined}
        />
      </div>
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
