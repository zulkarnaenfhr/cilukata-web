// Sesi aplikasi: pemilik data yang dipakai semua layar (kemajuan, mode, suara, materi yang sedang dipakai).
// Dibuat sekali di `app.ts`; tes membuatnya dengan penyimpanan memori dan pengambil data palsu.
import { languageInfo, type AppLanguage } from '@base/entity/app-language.model';
import { AKUN_KOSONG, type AkunPort } from '@base/entity/akun.model';
import type { Course } from '@base/entity/course.model';
import { speakerName, type LearnerName } from '@base/entity/learner-name.model';
import type { DaftarCerita, DataPanggilan } from '@base/entity/panggilan.model';
import { loadPanggilan } from '@resolver/panggilan-data.resolver';
import { loadCourse, materiLengkap, type DataFetcher } from '@resolver/course.resolver';
import { isPersisted, MemoryStorage, requestPersistence, type KeyValueStore, type PersistentStorageApi } from '@base/security/storage.service';
import { PemuatKamus } from '@resolver/kamus.resolver';
import { PemuatKamusJepang } from '@resolver/kamus-jepang.resolver';
import { PemuatGoresanJepang } from '@resolver/goresan-ja.resolver';
import { HanziDB } from './hanzi-db.service';
import { GoresanJepang } from './goresan-jepang.service';
import { LibraryStore } from './library-store.service';
import { filterForMode, ModeStore } from './mode-store.service';
import { ProgressStore } from './progress-store.service';
import { TampilanStore } from './tampilan-store.service';
import { speakingOff } from './speech-policy.service';
import { SpeechGrader } from './speech-grader.service';
import { PinyinTable } from '@base/entity/pinyin-table.model';
import { loadPinyin } from '@resolver/pinyin.resolver';
import { PetunjukPasang } from './petunjuk-pasang.service';
import { PWA_KOSONG, type PwaPort } from '@base/entity/pwa-port.model';
import { EFEK_KOSONG, PENGENAL_KOSONG, SUARA_KOSONG, type RecognitionPort, type SoundPort, type SpeechPort } from '@base/entity/speech-port.model';
import type { SpeechJudge } from './grading.service';
import { NOTIF_KOSONG, type NotifPort } from '@base/entity/notif-port.model';

/** Lama soal dengar/bicara dimatikan pelajar (md): 1 jam, sama dengan iOS. */
const JAM_MATI = 60 * 60 * 1000;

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
  /** `navigator.storage` (tes memberi tiruan); bawaan: milik browser. */
  penyimpananBrowser?: PersistentStorageApi;
  /** PWA (pendaftaran service worker dan pembaruan); bawaan: tidak aktif. */
  pwa?: PwaPort;
  /** Petunjuk "Tambah ke Layar Utama"; bawaan: dibuat dari penyimpanan sesi dan perangkat browser. */
  petunjukPasang?: PetunjukPasang;
  /** Notifikasi untuk pengingat; bawaan: tidak didukung. */
  notif?: NotifPort;
  /** Pembuat akun online; bawaan: tanpa akun (tidak ada yang diwajibkan). */
  akun?: (progress: ProgressStore, library: LibraryStore) => AkunPort;
}

/** Pemilik data aplikasi. */
export class Session {
  readonly progress: ProgressStore;
  readonly modes: ModeStore;
  /** Bahasa tampilan aplikasi (Indonesia atau Inggris); bukan bahasa yang dipelajari. */
  readonly tampilan: TampilanStore;
  /** Kartu hafalan dan catatan latihan menulis. */
  readonly library: LibraryStore;
  readonly speech: SpeechPort;
  readonly sound: SoundPort;
  readonly recognizer: RecognitionPort;
  readonly pwa: PwaPort;
  readonly petunjukPasang: PetunjukPasang;
  readonly notif: NotifPort;
  readonly akun: AkunPort;
  readonly random: () => number;
  readonly now: () => number;
  /** Batas waktu soal dengar/bicara dimatikan pelajar (md), atau null bila menyala. Lamanya sama dengan iOS: 1 jam. */
  private listeningOffUntil: number | null = null;
  private speakingOffUntil: number | null = null;
  /** Peringatan "tidak ada suara" di layar pelajaran sudah ditampilkan sekali. */
  voiceWarningShown = false;
  private readonly fetcher: DataFetcher | undefined;
  /** Sesi percobaan tanpa akun (lihat `sesiTamu`). */
  tamu = false;
  private readonly penyimpananBrowser: PersistentStorageApi | undefined;
  /** Tabel pinyin bila sudah dimuat (lihat `loadPinyin`). */
  private pinyin: PinyinTable | null = null;
  /** Kata kunci terakhir di Kamus, supaya kembali dari halaman detail tidak mengulang dari awal. */
  pencarian = '';
  /** Teman bicara terakhir di Video Call, supaya pilihan tidak hilang setelah satu telepon. */
  tokohPanggilan = '';
  /** Potongan kamus yang sudah diambil (dipakai bersama kedua mode). */
  private readonly pemuatKamus: PemuatKamus;
  /** Kamus bahasa Jepang (`data/kamus_ja.json`), dimuat saat tab Kamus Jepang dibuka. */
  readonly kamusJepang: PemuatKamusJepang;
  /** Goresan aksara Jepang (`data/goresan_ja.json`), dimuat saat latihan menulis Jepang dibuka. */
  private readonly pemuatGoresanJepang: PemuatGoresanJepang;
  private dbKamus: HanziDB | null = null;
  /** Materi siap tampil menurut bahasa, mode, dan nama (diganti bila salah satunya berubah). */
  private prepared: { key: string; course: Course } | null = null;

  constructor(deps: SessionDeps = {}) {
    const storage = deps.storage ?? new MemoryStorage();
    // Paling dulu: teks yang dibuat sesudahnya sudah memakai bahasa pilihan.
    this.tampilan = new TampilanStore(storage);
    this.progress = new ProgressStore({ storage });
    this.modes = new ModeStore(storage);
    // Jamnya mengikuti jam kemajuan, supaya tes cukup mengganti satu jam.
    this.library = new LibraryStore(storage, () => this.progress.clock());
    this.speech = deps.speech ?? SUARA_KOSONG;
    this.sound = deps.sound ?? EFEK_KOSONG;
    this.random = deps.random ?? Math.random;
    this.now = deps.now ?? (() => Date.now());
    this.fetcher = deps.fetcher;
    this.pemuatKamus = new PemuatKamus(deps.fetcher);
    this.kamusJepang = new PemuatKamusJepang(deps.fetcher);
    this.pemuatGoresanJepang = new PemuatGoresanJepang(deps.fetcher);
    this.penyimpananBrowser = deps.penyimpananBrowser;
    this.recognizer = deps.recognizer ?? PENGENAL_KOSONG;
    this.pwa = deps.pwa ?? PWA_KOSONG;
    this.petunjukPasang = deps.petunjukPasang ?? new PetunjukPasang(storage);
    this.notif = deps.notif ?? NOTIF_KOSONG;
    this.akun = deps.akun?.(this.progress, this.library) ?? AKUN_KOSONG;
  }

  /** Sesi untuk mencoba tanpa akun: Mode Anak (isi aman, tanpa mikrofon), disimpan di memori saja lalu dibuang. */
  sesiTamu(): Session {
    const tamu = new Session({ speech: this.speech, sound: this.sound, random: this.random, now: this.now, ...(this.fetcher ? { fetcher: this.fetcher } : {}) });
    tamu.tamu = true;
    tamu.modes.chooseKids();
    tamu.tampilan.pilih(this.tampilan.bahasa);
    return tamu;
  }

  /** Tampilkan pinyin (atau cara baca) di bawah teks. Tersimpan bersama kemajuan; diatur di Profil. */
  get showPinyin(): boolean { return this.progress.showPinyin; }
  set showPinyin(on: boolean) { this.progress.setShowPinyin(on); }

  /** Efek suara menyala. Tersimpan bersama kemajuan; diatur di Profil. */
  get soundEffectsOn(): boolean { return this.progress.soundEffects; }
  set soundEffectsOn(on: boolean) { this.progress.setSoundEffects(on); }

  /** Pelajar mematikan soal dengar ("Lagi tidak bisa dengar" atau di Profil): berlaku 1 jam, lalu menyala lagi sendiri. */
  get userListeningOff(): boolean { return this.listeningOffUntil !== null && this.now() < this.listeningOffUntil; }
  set userListeningOff(off: boolean) { this.listeningOffUntil = off ? this.now() + JAM_MATI : null; }
  /** Pelajar mematikan soal bicara; aturannya sama dengan `userListeningOff`. */
  get userSpeakingOff(): boolean { return this.speakingOffUntil !== null && this.now() < this.speakingOffUntil; }
  set userSpeakingOff(off: boolean) { this.speakingOffUntil = off ? this.now() + JAM_MATI : null; }
  /** Saat soal dengar menyala lagi (md), atau null bila sedang menyala. */
  get listeningOffEnds(): number | null { return this.userListeningOff ? this.listeningOffUntil : null; }
  /** Saat soal bicara menyala lagi (md), atau null bila sedang menyala. */
  get speakingOffEnds(): number | null { return this.userSpeakingOff ? this.speakingOffUntil : null; }

  /** Kamus menurut mode yang berlaku sekarang (Mode Anak memakai daftar aman). */
  get kamus(): HanziDB {
    if (this.dbKamus?.restricted !== this.modes.restricted) this.dbKamus = new HanziDB(this.pemuatKamus, this.modes.restricted);
    return this.dbKamus;
  }

  /** Goresan aksara Jepang menurut mode yang berlaku sekarang (Mode Anak membuang aksara berpemicu daftar saring). */
  async goresanJepang(): Promise<GoresanJepang> {
    return new GoresanJepang(await this.pemuatGoresanJepang.muat(), this.modes.restricted);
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

  /** Data Video Call (tokoh, naskah, dan cerita panjang); diambil sekali lalu dipakai ulang. */
  dataPanggilan(): Promise<{ data: DataPanggilan; cerita: DaftarCerita }> {
    return loadPanggilan(this.fetcher);
  }

  /** Nama pelajar untuk naskah, dengan pinyin nama Mandarin. */
  async pelajar(): Promise<LearnerName> {
    await this.loadPinyin();
    return this.progress.learnerName((hz) => this.pinyinTable.teks(hz));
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
    // Materi yang belum utuh (tingkat lanjut belum bisa diunduh) dicoba dimuat lagi.
    if (this.prepared?.key !== key || !materiLengkap(this.language)) {
      const course = await this.materi(this.language);
      this.prepared = { key, course };
    }
    this.progress.configure(this.prepared.course);
    return this.prepared.course;
  }

  /**
   * Materi satu bahasa (boleh bukan bahasa yang sedang dipelajari), disaring menurut mode dan memakai nama pelajar.
   * Tidak mengubah urutan pelajaran di `ProgressStore`.
   */
  async materi(bahasa: AppLanguage): Promise<Course> {
    if (this.progress.chineseName !== '') await this.loadPinyin();
    const learner = this.progress.learnerName(this.pinyin ? (hz) => this.pinyin!.teks(hz) : undefined);
    return loadCourse(bahasa, { learner, filter: filterForMode(this.modes.mode) }, this.fetcher);
  }

  /** Naik bila halaman yang sedang tampil harus dibuat ulang (lihat `segarkan`). */
  nomorHalaman = 0;
  private readonly pendengarHalaman = new Set<() => void>();

  /** Mendaftar pendengar `nomorHalaman`. Mengembalikan fungsi berhenti. */
  subscribe(listener: () => void): () => void {
    this.pendengarHalaman.add(listener);
    return () => this.pendengarHalaman.delete(listener);
  }

  /**
   * Tab lain menulis penyimpanan (peristiwa `storage`): baca ulang data yang berubah. Bila isi menjadi dibatasi
   * (Mode Anak) atau bahasanya berganti, halaman dibuat ulang supaya yang tidak boleh tampil ikut tertutup.
   */
  segarkan(): void {
    const bahasa = this.language;
    const dibatasi = this.modes.restricted;
    this.progress.segarkan();
    this.library.segarkan();
    this.modes.segarkan();
    this.tampilan.segarkan();
    this.akun.segarkan();
    if (this.language === bahasa && (dibatasi || !this.modes.restricted)) return;
    this.nomorHalaman += 1;
    for (const l of [...this.pendengarHalaman]) l();
  }

  /** "Atur ulang kemajuan": menghapus semua data belajar. Nama, bahasa, mode, dan pengaturan tetap. */
  resetBelajar(): void {
    this.userListeningOff = false;
    this.userSpeakingOff = false;
    this.library.reset();
    this.progress.resetAll();
  }

  /** Meminta browser menjaga data situs (`navigator.storage.persist()`). true bila diberikan; tidak pernah melempar galat. */
  requestPersistence(): Promise<boolean> {
    return requestPersistence(this.penyimpananBrowser ?? globalThis.navigator?.storage);
  }

  /** Apakah browser sudah berjanji menjaga data situs ini. */
  isPersisted(): Promise<boolean> {
    return isPersisted(this.penyimpananBrowser ?? globalThis.navigator?.storage);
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
