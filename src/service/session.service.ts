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
import { SpeechGrader } from './speech-grader.service';
import { PinyinTable } from '@base/entity/pinyin-table.model';
import { loadPinyin } from '@resolver/pinyin.resolver';
import { EFEK_KOSONG, PENGENAL_KOSONG, SUARA_KOSONG, type RecognitionPort, type SoundPort, type SpeechPort } from '@base/entity/speech-port.model';
import type { SpeechJudge } from './grading.service';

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
  /** Pengenalan ucapan; bawaan: tidak ada (soal bicara dilewati). */
  recognizer?: RecognitionPort;
}

/** Pemilik data aplikasi. */
export class Session {
  readonly progress: ProgressStore;
  readonly modes: ModeStore;
  readonly speech: SpeechPort;
  readonly sound: SoundPort;
  readonly recognizer: RecognitionPort;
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
  /** Tabel pinyin bila sudah dimuat (lihat `loadPinyin`). */
  private pinyin: PinyinTable | null = null;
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
    this.recognizer = deps.recognizer ?? PENGENAL_KOSONG;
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
  get speakingOff(): boolean { return this.userSpeakingOff || speakingOff(this.modes.mode, this.recognizer.available); }

  /** Tabel pinyin yang sudah dimuat; tabel kosong bila belum (aksara dipakai apa adanya). */
  get pinyinTable(): PinyinTable { return this.pinyin ?? new PinyinTable(); }

  /**
   * Memuat tabel pinyin (sekali). Gagal memuat tidak menghentikan apa pun: penilaian jatuh ke pencocokan
   * aksara apa adanya dan pinyin nama memakai Hanzi apa adanya. Mengembalikan true bila tabel siap.
   */
  async loadPinyin(): Promise<boolean> {
    if (this.pinyin) return true;
    try {
      this.pinyin = await loadPinyin(this.fetcher);
      return true;
    } catch {
      return false;
    }
  }

  /** Penilai ucapan untuk soal bicara (`isCorrectHeard`). Memakai tabel pinyin yang sudah dimuat. */
  get judge(): SpeechJudge {
    return new SpeechGrader(this.pinyinTable).judge;
  }

  /** Nama pembicara tokoh utama di dialog (Hanzi di kursus Mandarin, nama Latin di kursus Inggris). */
  get speaker(): string { return speakerName(this.progress.learnerName(), this.language); }

  /**
   * Materi yang siap tampil untuk bahasa sekarang: disaring menurut mode, nama pelajar diganti,
   * lalu urutan pelajarannya diberikan ke `ProgressStore`. Hasil dipakai ulang selama pengaturannya sama.
   */
  async course(): Promise<Course> {
    // Pinyin nama Mandarin butuh tabel; tanpa nama Mandarin tabel tidak perlu dimuat.
    if (this.progress.chineseName !== '') await this.loadPinyin();
    const learner = this.progress.learnerName(this.pinyin ? (hz) => this.pinyin!.teks(hz) : undefined);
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
