// Sesi aplikasi: pemilik data yang dipakai semua layar (kemajuan, mode, suara, materi yang sedang dipakai).
// Dibuat sekali di `app.ts`; tes membuatnya dengan penyimpanan memori dan pengambil data palsu.
import { languageInfo, type AppLanguage } from '@base/entity/app-language.model';
import type { Course } from '@base/entity/course.model';
import { speakerName } from '@base/entity/learner-name.model';
import { loadCourse, type DataFetcher } from '@resolver/course.resolver';
import { MemoryStorage, type KeyValueStore } from '@base/security/storage.service';
import { filterForMode, ModeStore } from './mode-store.service';
import { ProgressStore } from './progress-store.service';
import { speakingOff } from './speech-policy.service';
import { EFEK_KOSONG, SUARA_KOSONG, type SoundPort, type SpeechPort } from '@base/entity/speech-port.model';

/** Bahan yang bisa diganti saat membuat sesi (tes memberi tiruan). */
export interface SessionDeps {
  storage?: KeyValueStore;
  fetcher?: DataFetcher;
  speech?: SpeechPort;
  sound?: SoundPort;
  /** Bilangan acak 0..1 untuk mengacak opsi dan ubin. */
  random?: () => number;
  /** Waktu sekarang (md), untuk lama pelajaran. */
  now?: () => number;
  /** Apakah browser punya pengenalan ucapan (dipasang di T15; sampai saat itu selalu tidak ada). */
  recognitionAvailable?: () => boolean;
}

/** Pemilik data aplikasi. */
export class Session {
  readonly progress: ProgressStore;
  readonly modes: ModeStore;
  readonly speech: SpeechPort;
  readonly sound: SoundPort;
  readonly random: () => number;
  readonly now: () => number;
  /** Tampilkan pinyin (atau cara baca) di bawah teks. Pengaturannya di Profil (T16). */
  showPinyin = true;
  /** Pelajar menekan "Lagi tidak bisa dengar": soal dengar diubah selama halaman terbuka. */
  userListeningOff = false;
  /** Pelajar menekan "Lagi tidak bisa bicara": soal bicara dilewati selama halaman terbuka. */
  userSpeakingOff = false;
  /** Efek suara menyala (pengaturannya di Profil, T16). */
  soundEffectsOn = true;
  /** Peringatan "tidak ada suara" di layar pelajaran sudah ditampilkan sekali. */
  voiceWarningShown = false;
  private readonly fetcher: DataFetcher | undefined;
  private readonly recognition: () => boolean;
  /** Materi siap tampil menurut bahasa, mode, dan nama (diganti bila salah satunya berubah). */
  private prepared: { key: string; course: Course } | null = null;

  constructor(deps: SessionDeps = {}) {
    const storage = deps.storage ?? new MemoryStorage();
    this.progress = new ProgressStore({ storage });
    this.modes = new ModeStore(storage);
    this.speech = deps.speech ?? SUARA_KOSONG;
    this.sound = deps.sound ?? EFEK_KOSONG;
    this.random = deps.random ?? Math.random;
    this.now = deps.now ?? (() => Date.now());
    this.fetcher = deps.fetcher;
    this.recognition = deps.recognitionAvailable ?? (() => false);
  }

  /** Bahasa yang sedang dipelajari. */
  get language(): AppLanguage { return this.progress.language; }

  /** Kode suara bahasa yang sedang dipelajari ("zh-CN" atau "en-US"). */
  get voiceLanguage(): string { return languageInfo(this.language).voiceLanguage; }

  /** Soal dengar diubah menjadi soal baca: pelajar memintanya, atau perangkat tidak punya suaranya. */
  get listeningOff(): boolean { return this.userListeningOff || this.voiceMissing; }

  /** Perangkat dipastikan tidak punya suara untuk bahasa yang dipelajari. */
  get voiceMissing(): boolean { return !this.speech.hasVoice(this.voiceLanguage); }

  /** Soal bicara mati: Mode Anak selalu, Dewasa bila browser tidak punya pengenalan ucapan, atau pelajar memintanya. */
  get speakingOff(): boolean { return this.userSpeakingOff || speakingOff(this.modes.mode, this.recognition()); }

  /** Nama pembicara tokoh utama di dialog (Hanzi di kursus Mandarin, nama Latin di kursus Inggris). */
  get speaker(): string { return speakerName(this.progress.learnerName(), this.language); }

  /**
   * Materi yang siap tampil untuk bahasa sekarang: disaring menurut mode, nama pelajar diganti,
   * lalu urutan pelajarannya diberikan ke `ProgressStore`. Hasil dipakai ulang selama pengaturannya sama.
   */
  async course(): Promise<Course> {
    const learner = this.progress.learnerName();
    const key = [this.language, this.modes.restricted ? 'anak' : 'dewasa', learner.hz, learner.py, learner.id].join('|');
    if (this.prepared?.key !== key) {
      const course = await loadCourse(this.language, { learner, filter: filterForMode(this.modes.mode) }, this.fetcher);
      this.prepared = { key, course };
    }
    this.progress.configure(this.prepared.course);
    return this.prepared.course;
  }

  /** Mengganti bahasa belajar (tersimpan). */
  setLanguage(bahasa: AppLanguage): void {
    this.userListeningOff = false;
    this.userSpeakingOff = false;
    this.progress.setLanguage(bahasa);
  }

  /** Mengacak daftar (Fisher-Yates) dengan bilangan acak sesi. Mengembalikan salinan. */
  shuffle<T>(daftar: readonly T[]): T[] {
    const a = [...daftar];
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(this.random() * (i + 1));
      [a[i], a[j]] = [a[j]!, a[i]!];
    }
    return a;
  }
}
