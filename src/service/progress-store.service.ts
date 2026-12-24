// Kemajuan belajar: pelajaran selesai, XP, hari beruntun, penguncian, lompat, dan buku kesalahan.
// Padanan `ProgressStore` di iOS (aturannya sama persis, termasuk perbaikan hari beruntun lintas zona waktu).
// Perbedaan sengaja: hati tidak dipakai (tak terbatas) dan tanpa akun online.
// Kolom baru selalu opsional saat dibaca, supaya data lama tetap terbaca.
import type { AppLanguage } from '@base/entity/app-language.model';
import { bahasaPelajaran, isAppLanguage } from '@base/entity/app-language.model';
import type { Course, CourseUnit, Lesson } from '@base/entity/course.model';
import { allLessons } from '@base/entity/course.model';
import { JUMLAH_BABAK } from '@base/entity/panggilan.model';
import { idKata } from '@base/helper/util/kata.util';
import { DEFAULT_NAME, makeLearnerName, type LearnerName, type PinyinOf } from '@base/entity/learner-name.model';
import { defaultStorage, type KeyValueStore } from '@base/security/storage.service';
import { storageKey, VersionedStore } from '@base/security/versioned-store.service';
import { jadwalBerikut, type Penilaian } from './jadwal.service';

/** Status kartu pelajaran di peta belajar. Selalu ditampilkan sebagai ikon dan tulisan. */
export type LessonStatus = 'selesai' | 'sekarang' | 'terbuka' | 'dilewati' | 'terkunci';

/** Satu soal di buku kesalahan. Isi soal tidak disimpan, hanya dicari lewat `Exercise.key`. */
export interface Mistake {
  /** Berapa kali salah. */
  wrong: number;
  /** Benar beruntun sejak salah terakhir. */
  right: number;
  /** Detik Unix saat salah terakhir. */
  lastWrong: number;
}

/** Yang dikenali dari sebuah pelajaran: cukup id-nya (objek pelajaran dibuat ulang bila materi disaring). */
export type LessonRef = Pick<Lesson, 'id'>;

/** Bentuk data yang disimpan di `cilukata.progress.v1` (isi versi 1). Kolom baru harus opsional. */
/** Jadwal satu kata ulangan kosakata yang sudah pernah diulang. */
export interface JadwalKata {
  box: number;
  /** Jatuh tempo (milidetik). */
  due: number;
  /** Hari pertama kali diulang ("yyyy-MM-dd"), untuk batas kata baru per hari. */
  first: string;
}

/** Kemajuan satu cerita panjang Video Call. */
export interface KemajuanCerita {
  /** Babak berikutnya (2-5), atau null bila mulai dari babak 1. */
  next: number | null;
  /** Pernah tamat. */
  done: boolean;
}

/** Ringkasan tujuh hari terakhir untuk Profil. */
export interface LaporanMingguan {
  /** Tujuh hari, yang terakhir hari ini. */
  hari: { tanggal: string; xp: number }[];
  xp: number;
  hariBelajar: number;
  /** Soal yang salah dalam tujuh hari ini. */
  salah: number;
  /** Kata ulangan yang sudah nempel (lolos minimal dua kotak). */
  kata: number;
  disimak: number;
  saran: 'buku' | 'rutin' | 'simak' | 'panggilan';
}

/** Paling banyak kata baru yang dikenalkan ulangan kosakata per hari. */
export const KATA_BARU_PER_HARI = 10;

export interface ProgressData {
  /** id pelajaran -> berapa kali selesai. */
  completed: Record<string, number>;
  /** id pelajaran yang dilompati. */
  skipped: string[];
  xp: number;
  streak: number;
  /** Tanggal belajar terakhir, "yyyy-MM-dd" menurut zona waktu perangkat. */
  lastStudyKey: string | null;
  /** "yyyy-MM-dd" -> XP hari itu. */
  dailyXP: Record<string, number>;
  dailyGoal: number;
  freeMode: boolean;
  userName: string;
  chineseName: string;
  language: AppLanguage;
  mistakes: Record<string, Mistake>;
  /** Efek suara menyala (kolom ditambah di T16; data lama tanpa kolom ini dianggap menyala). */
  soundEffects: boolean;
  /** Tampilkan pinyin atau cara baca di bawah teks (kolom ditambah di T16; bawaan menyala). */
  showPinyin: boolean;
  /** Persen terbaik ujian akhir per id unit (T24). */
  examBest: Record<string, number>;
  /** Hari terakhir pemanasan tampil, "yyyy-MM-dd", untuk kedua bahasa bersama (T24). */
  warmupDay: string | null;
  /** Ajakan tes penempatan di peta sudah ditutup atau tesnya sudah dijawab (T25). */
  placementDismissed: boolean;
  /** Jadwal ulangan kosakata per kata "kata|cara baca" (T26). */
  vocab: Record<string, JadwalKata>;
  /** Pengingat belajar harian menyala (T27). */
  reminderOn: boolean;
  /** Jam pengingat, menit sejak tengah malam. */
  reminderMinutes: number;
  /** Id topik Video Call yang pernah diselesaikan (T29). */
  callsDone: string[];
  /** Id percakapan Menyimak yang sudah diputar sampai habis; tidak ada bila belum satu pun. */
  listened?: string[];
  /** Kemajuan cerita panjang per id topik (T29). */
  stories: Record<string, KemajuanCerita>;
}

/** Nilai awal untuk pelajar baru. */
export function defaultProgress(): ProgressData {
  return {
    completed: {}, skipped: [], xp: 0, streak: 0, lastStudyKey: null, dailyXP: {}, dailyGoal: 30,
    freeMode: false, userName: DEFAULT_NAME, chineseName: '', language: 'mandarin', mistakes: {},
    soundEffects: true, showPinyin: true, examBest: {}, warmupDay: null,
    placementDismissed: false, vocab: {}, reminderOn: false, reminderMinutes: 19 * 60,
    callsDone: [], stories: {},
  };
}

/** True bila nilai adalah objek biasa. */
function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

/** True bila bilangan bulat tak negatif. */
function isCount(v: unknown): v is number {
  return typeof v === 'number' && Number.isInteger(v) && v >= 0;
}

/** Memeriksa peta teks -> bilangan; null bila bentuknya salah. */
function countMap(v: unknown): Record<string, number> | null {
  if (!isRecord(v)) return null;
  const out: Record<string, number> = {};
  for (const [k, n] of Object.entries(v)) {
    if (!isCount(n)) return null;
    out[k] = n;
  }
  return out;
}

/** Jadwal ulangan kosakata tersimpan; null bila ada yang tidak masuk akal. */
function jadwalMap(v: unknown): Record<string, JadwalKata> | null {
  if (!isRecord(v)) return null;
  const out: Record<string, JadwalKata> = {};
  for (const [k, j] of Object.entries(v)) {
    if (!isRecord(j) || !isCount(j.box) || !isCount(j.due) || typeof j.first !== 'string') return null;
    out[k] = { box: j.box, due: j.due, first: j.first };
  }
  return out;
}

/** Kemajuan cerita yang masuk akal. Entri rusak atau kosong dibuang, tidak menolak data lain (sama dengan iOS). */
function ceritaMap(v: unknown): Record<string, KemajuanCerita> {
  const out: Record<string, KemajuanCerita> = {};
  if (!isRecord(v)) return out;
  for (const [k, c] of Object.entries(v)) {
    if (!isRecord(c)) continue;
    const next = isCount(c.next) && c.next >= 2 && c.next <= JUMLAH_BABAK ? c.next : null;
    const done = c.done === true;
    if (next !== null || done) out[k] = { next, done };
  }
  return out;
}

/** Memeriksa data tersimpan dan melengkapi kolom yang belum ada. null bila tidak masuk akal. */
export function validateProgress(raw: unknown): ProgressData | null {
  if (!isRecord(raw)) return null;
  const d = defaultProgress();
  const completed = countMap(raw.completed ?? {});
  const dailyXP = countMap(raw.dailyXP ?? {});
  const examBest = countMap(raw.examBest ?? {});
  const vocab = jadwalMap(raw.vocab ?? {});
  if (!completed || !dailyXP || !examBest || !vocab) return null;
  const skipped = raw.skipped ?? [];
  if (!Array.isArray(skipped) || !skipped.every((s) => typeof s === 'string')) return null;
  if (!isCount(raw.xp ?? 0) || !isCount(raw.streak ?? 0)) return null;
  const last = raw.lastStudyKey ?? null;
  if (last !== null && (typeof last !== 'string' || dayNumber(last) === null)) return null;
  const mistakes: Record<string, Mistake> = {};
  if (raw.mistakes !== undefined) {
    if (!isRecord(raw.mistakes)) return null;
    for (const [k, m] of Object.entries(raw.mistakes)) {
      if (!isRecord(m) || !isCount(m.wrong) || !isCount(m.right) || !isCount(m.lastWrong)) return null;
      mistakes[k] = { wrong: m.wrong, right: m.right, lastWrong: m.lastWrong };
    }
  }
  return {
    completed, skipped: [...new Set(skipped as string[])], dailyXP, mistakes, lastStudyKey: last,
    xp: (raw.xp as number | undefined) ?? 0,
    streak: (raw.streak as number | undefined) ?? 0,
    dailyGoal: isCount(raw.dailyGoal) && raw.dailyGoal > 0 ? raw.dailyGoal : d.dailyGoal,
    freeMode: raw.freeMode === true,
    userName: typeof raw.userName === 'string' ? raw.userName : d.userName,
    chineseName: typeof raw.chineseName === 'string' ? raw.chineseName : d.chineseName,
    language: isAppLanguage(raw.language) ? raw.language : d.language,
    soundEffects: raw.soundEffects !== false,
    showPinyin: raw.showPinyin !== false,
    examBest,
    warmupDay: typeof raw.warmupDay === 'string' ? raw.warmupDay : null,
    placementDismissed: raw.placementDismissed === true,
    vocab,
    reminderOn: raw.reminderOn === true,
    reminderMinutes: isCount(raw.reminderMinutes) && raw.reminderMinutes < 24 * 60 ? Math.floor(raw.reminderMinutes) : d.reminderMinutes,
    callsDone: Array.isArray(raw.callsDone) ? [...new Set(raw.callsDone.filter((x): x is string => typeof x === 'string'))] : [],
    stories: ceritaMap(raw.stories),
    ...(Array.isArray(raw.listened) && raw.listened.length ? { listened: [...new Set(raw.listened.filter((x): x is string => typeof x === 'string'))] } : {}),
  };
}

const formatters = new Map<string, Intl.DateTimeFormat>();

/** Kunci tanggal "yyyy-MM-dd" untuk sebuah saat di zona waktu tertentu (tidak bergantung bahasa perangkat). */
export function dayKey(date: Date, timeZone: string): string {
  let f = formatters.get(timeZone);
  if (!f) {
    f = new Intl.DateTimeFormat('en-US', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' });
    formatters.set(timeZone, f);
  }
  const parts = f.formatToParts(date);
  const part = (type: string): string => parts.find((p) => p.type === type)?.value ?? '';
  return `${part('year').padStart(4, '0')}-${part('month')}-${part('day')}`;
}

/** Nomor urut hari dari "yyyy-MM-dd", dihitung di UTC agar tiap hari tepat 24 jam. null bila bukan tanggal sah. */
export function dayNumber(key: string): number | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(key);
  if (!m) return null;
  const ms = Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  const back = new Date(ms);
  // Tanggal mustahil seperti 2026-02-31 bergeser; tolak.
  if (back.getUTCFullYear() !== Number(m[1]) || back.getUTCMonth() !== Number(m[2]) - 1 || back.getUTCDate() !== Number(m[3])) return null;
  return Math.round(ms / 86_400_000);
}

/** Pilihan membuat `ProgressStore`. */
export interface ProgressStoreOptions {
  /** Tempat simpan; bawaan localStorage (atau memori bila dilarang). */
  storage?: KeyValueStore;
  /** Jam; tes menggantinya. */
  clock?: () => Date;
  /** Zona waktu perangkat; tes menggantinya. */
  timeZone?: () => string;
}

/** Menyimpan kemajuan belajar. Setiap perubahan langsung ditulis ke penyimpanan. */
export class ProgressStore {
  /** Batas hati bila suatu hari dipakai. */
  static readonly maxHearts = 100;
  /** Hati tak terbatas: salah jawab tidak mengurangi apa pun. */
  static readonly unlimitedHearts = true;
  /** Paling banyak soal di buku kesalahan. */
  static readonly mistakeLimit = 200;

  /** Jam dan zona waktu bisa diganti (tes). */
  clock: () => Date;
  timeZone: () => string;
  /** False bila penulisan terakhir gagal (mis. ruang penuh); aplikasi tetap jalan tetapi tidak tersimpan. */
  saveOk = true;
  /** Hasil membaca data saat dibuka ('kosong', 'ok', 'rusak', ...), untuk pesan ke pelajar. */
  readonly loadStatus: string;

  private data: ProgressData;
  private readonly store: VersionedStore<ProgressData>;
  private readonly listeners = new Set<() => void>();
  /** Urutan semua pelajaran yang sedang tampil (sesudah saringan mode). */
  private order: Lesson[] = [];
  /** id pelajaran -> id pelajaran sebelumnya. */
  private prevOf = new Map<string, string>();

  /** Membuka kemajuan dari penyimpanan. Data rusak disalin dulu (lihat VersionedStore), lalu mulai kosong. */
  constructor(options: ProgressStoreOptions = {}) {
    this.clock = options.clock ?? (() => new Date());
    this.timeZone = options.timeZone ?? (() => Intl.DateTimeFormat().resolvedOptions().timeZone);
    this.store = new VersionedStore<ProgressData>({
      key: storageKey('progress'), version: 1, validate: validateProgress, storage: options.storage ?? defaultStorage(),
    });
    const loaded = this.store.load();
    this.loadStatus = loaded.status;
    this.data = loaded.data ?? defaultProgress();
  }

  // MARK: Pembaca sederhana

  get xp(): number { return this.data.xp; }
  get streak(): number { return this.data.streak; }
  get dailyGoal(): number { return this.data.dailyGoal; }
  get freeMode(): boolean { return this.data.freeMode; }
  get language(): AppLanguage { return this.data.language; }
  get userName(): string { return this.data.userName; }
  get chineseName(): string { return this.data.chineseName; }
  get soundEffects(): boolean { return this.data.soundEffects; }
  get showPinyin(): boolean { return this.data.showPinyin; }
  /** Kunci tanggal terakhir belajar, atau null. */
  get lastStudyKey(): string | null { return this.data.lastStudyKey; }
  /** Hati selalu penuh karena tak terbatas. */
  get hearts(): number { return ProgressStore.maxHearts; }
  /** Buku kesalahan (salinan; jangan diubah dari luar). */
  get mistakes(): Readonly<Record<string, Mistake>> { return this.data.mistakes; }

  /** Nama tokoh utama pengganti "Andi". Pengubah Hanzi ke pinyin menyusul di T15. */
  learnerName(pinyinOf?: PinyinOf): LearnerName {
    return makeLearnerName(this.data.userName, this.data.chineseName, pinyinOf);
  }

  /** Mendaftar pendengar perubahan (untuk layar). Mengembalikan fungsi berhenti. */
  subscribe(listener: () => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  /**
   * Mengambil isi terbaru bila tab lain sudah menulis. Dipanggil di awal setiap perubahan, supaya yang disimpan
   * selalu "isi terbaru + perubahan ini" dan kemajuan dari tab lain tidak tertimpa.
   */
  segarkan(): void {
    const baru = this.store.loadBerubah();
    if (!baru) return;
    this.data = baru;
    this.beritahu();
  }

  // MARK: Pengaturan

  /** Mengganti nama pelajar (Latin). */
  setUserName(name: string): void { this.segarkan(); this.data.userName = name; this.save(); }
  /** Mengganti nama Mandarin (Hanzi, opsional). */
  setChineseName(name: string): void { this.segarkan(); this.data.chineseName = name; this.save(); }
  /** Mengganti bahasa yang dipelajari. */
  setLanguage(language: AppLanguage): void { this.segarkan(); this.data.language = language; this.save(); }
  /** Mode bebas: semua pelajaran terbuka tanpa harus berurutan. */
  setFreeMode(on: boolean): void { this.segarkan(); this.data.freeMode = on; this.save(); }
  /** Menyalakan atau mematikan efek suara. */
  setSoundEffects(on: boolean): void { this.segarkan(); this.data.soundEffects = on; this.save(); }
  /** Menampilkan atau menyembunyikan pinyin (cara baca) di bawah teks. */
  setShowPinyin(on: boolean): void { this.segarkan(); this.data.showPinyin = on; this.save(); }

  /** Pengingat harian menyala. */
  get reminderOn(): boolean { return this.data.reminderOn; }
  /** Jam pengingat, menit sejak tengah malam. */
  get reminderMinutes(): number { return this.data.reminderMinutes; }
  /** Menyalakan atau mematikan pengingat harian. */
  setReminderOn(on: boolean): void { this.segarkan(); this.data.reminderOn = on; this.save(); }
  /** Mengganti jam pengingat (0..1439); nilai lain diabaikan. */
  setReminderMinutes(menit: number): void {
    if (!Number.isInteger(menit) || menit < 0 || menit >= 24 * 60) return;
    this.segarkan();
    this.data.reminderMinutes = menit;
    this.save();
  }

  // MARK: Pelajaran

  /** Menyimpan urutan pelajaran materi yang tampil, untuk menentukan mana yang terbuka. */
  configure(course: Course): void {
    this.order = allLessons(course);
    this.prevOf = new Map();
    this.order.forEach((l, i) => { if (i > 0) this.prevOf.set(l.id, this.order[i - 1]!.id); });
  }

  /** Sudah berapa kali diselesaikan. */
  timesCompleted(lesson: LessonRef): number { return this.data.completed[lesson.id] ?? 0; }

  /** Urutan pelajaran di materi yang tampil, dari 0 (dipakai untuk membagikan stiker). */
  posisi(lesson: LessonRef): number { return Math.max(0, this.order.findIndex((l) => l.id === lesson.id)); }

  /** Apakah pelajaran sudah pernah diselesaikan. */
  isCompleted(lesson: LessonRef): boolean { return this.timesCompleted(lesson) > 0; }

  /** Semua pelajaran selesai di bahasa yang sedang dipelajari, termasuk yang sedang tidak tampil di Mode Anak. */
  get completedInLanguage(): number {
    return Object.entries(this.data.completed).filter(([id, n]) => n > 0 && bahasaPelajaran(id) === this.data.language).length;
  }

  /** Dilompati dan belum pernah diselesaikan. */
  isSkipped(lesson: LessonRef): boolean { return this.data.skipped.includes(lesson.id) && !this.isCompleted(lesson); }

  /** Selesai atau dilompati: cukup untuk membuka pelajaran berikutnya. */
  private isPassed(id: string): boolean { return (this.data.completed[id] ?? 0) > 0 || this.data.skipped.includes(id); }

  /** Pelajaran yang ikut dilompati bila pelajar langsung ke `lesson` (hanya yang tampil dan belum lulus). */
  lessonsToSkip(lesson: LessonRef): Lesson[] {
    const idx = this.order.findIndex((l) => l.id === lesson.id);
    if (idx < 0) return [];
    return this.order.slice(0, idx).filter((l) => !this.isPassed(l.id));
  }

  /** Lompat langsung ke `lesson`: semua pelajaran sebelumnya yang belum lulus ditandai "dilewati" (tanpa XP). */
  jump(lesson: LessonRef): void {
    this.segarkan();
    for (const l of this.lessonsToSkip(lesson)) if (!this.data.skipped.includes(l.id)) this.data.skipped.push(l.id);
    this.save();
  }

  /** Terbuka bila mode bebas, sudah lulus atau dilewati, atau pelajaran sebelumnya lulus. Yang pertama selalu terbuka. */
  isUnlocked(lesson: LessonRef): boolean {
    // Yang sudah selesai tidak terkunci lagi, walau pelajaran sebelumnya baru tampil setelah mode berganti.
    if (this.data.freeMode || this.isPassed(lesson.id)) return true;
    const prev = this.prevOf.get(lesson.id);
    return prev === undefined ? true : this.isPassed(prev);
  }

  /** Pelajaran berikutnya yang harus dikerjakan (tombol "Main"); undefined bila semua sudah lulus. */
  currentLesson(): Lesson | undefined {
    return this.order.find((l) => !this.isPassed(l.id));
  }

  /** Status pelajaran untuk peta belajar. */
  status(lesson: Lesson): LessonStatus {
    if (this.isCompleted(lesson)) return 'selesai';
    if (this.isSkipped(lesson)) return 'dilewati';
    if (!this.isUnlocked(lesson)) return 'terkunci';
    return this.currentLesson()?.id === lesson.id ? 'sekarang' : 'terbuka';
  }

  /** Belum punya XP dan belum menyelesaikan pelajaran apa pun. */
  get isNewLearner(): boolean { return this.data.xp === 0 && Object.keys(this.data.completed).length === 0; }

  /** Jumlah pelajaran selesai di satu unit. */
  completedCount(unit: CourseUnit): number { return unit.lessons.filter((l) => this.isCompleted(l)).length; }

  /** Menutup sesi pelajaran: tambah XP, hitungan selesai, dan hari beruntun. */
  finish(lesson: LessonRef, earnedXP: number): void {
    this.segarkan();
    this.data.completed[lesson.id] = (this.data.completed[lesson.id] ?? 0) + 1;
    this.data.xp += earnedXP;
    this.data.dailyXP[this.todayKey] = (this.data.dailyXP[this.todayKey] ?? 0) + earnedXP;
    this.updateStreak();
    this.save();
  }

  /** XP dari kegiatan selain pelajaran. */
  addXP(amount: number): void {
    this.segarkan();
    this.data.xp += amount;
    this.data.dailyXP[this.todayKey] = (this.data.dailyXP[this.todayKey] ?? 0) + amount;
    this.updateStreak();
    this.save();
  }

  /** XP yang didapat hari ini. */
  get todayXP(): number { return this.data.dailyXP[this.todayKey] ?? 0; }

  laporanMingguan(): LaporanMingguan {
    const sekarang = this.clock().getTime();
    const hari = [6, 5, 4, 3, 2, 1, 0].map((n) => {
      const tanggal = dayKey(new Date(sekarang - n * 86_400_000), this.timeZone());
      return { tanggal, xp: this.data.dailyXP[tanggal] ?? 0 };
    });
    const hariBelajar = hari.filter((h) => h.xp > 0).length;
    const salah = Object.values(this.data.mistakes).filter((m) => sekarang / 1000 - m.lastWrong < 7 * 86_400).length;
    const disimak = this.data.listened?.length ?? 0;
    return {
      hari, hariBelajar, salah, disimak,
      xp: hari.reduce((t, h) => t + h.xp, 0),
      kata: Object.values(this.data.vocab).filter((j) => j.box >= 2).length,
      saran: salah >= 5 ? 'buku' : hariBelajar < 4 ? 'rutin' : disimak === 0 ? 'simak' : 'panggilan',
    };
  }

  // MARK: Buku kesalahan

  /**
   * Mencatat hasil satu soal. Salah: dicatat. Benar: hanya berarti bila soalnya ada di buku;
   * dua kali benar beruntun mengeluarkannya. Paling banyak 200 soal; yang paling lama tidak salah dibuang.
   */
  noteAnswer(key: string, correct: boolean): void {
    this.segarkan();
    const book = this.data.mistakes;
    if (correct) {
      const m = book[key];
      if (!m) return;
      m.right += 1;
      if (m.right >= 2) delete book[key];
    } else {
      const m = book[key] ?? { wrong: 0, right: 0, lastWrong: 0 };
      m.wrong += 1;
      m.right = 0;
      m.lastWrong = Math.trunc(this.clock().getTime() / 1000);
      book[key] = m;
      // Yang paling lama tidak salah dibuang, bukan yang baru masuk.
      while (Object.keys(book).length > ProgressStore.mistakeLimit) {
        const oldest = Object.entries(book)
          .filter(([k]) => k !== key)
          .sort(([ka, a], [kb, b]) => a.lastWrong - b.lastWrong || (ka < kb ? -1 : ka > kb ? 1 : 0))[0];
        if (!oldest) break;
        delete book[oldest[0]];
      }
    }
    this.save();
  }

  // MARK: Ujian akhir unit dan pemanasan

  /** Persen terbaik ujian per id unit. */
  get examBest(): Readonly<Record<string, number>> { return this.data.examBest; }

  /** Nilai yang lebih rendah tidak menimpa. Ujian selesai terhitung untuk hari beruntun. */
  finishExam(unitId: string, percent: number): void {
    this.segarkan();
    this.data.examBest[unitId] = Math.max(this.data.examBest[unitId] ?? 0, percent);
    this.updateStreak();
    this.save();
  }

  /** Pemanasan hanya sekali sehari (tanggal perangkat). */
  get warmupShownToday(): boolean { return this.data.warmupDay === this.todayKey; }

  /** Pemanasan dianggap sudah muncul hari ini. */
  markWarmupShown(): void {
    this.segarkan();
    this.data.warmupDay = this.todayKey;
    this.save();
  }

  // MARK: Tes penempatan

  /** Ajakan tes penempatan sudah ditutup. */
  get placementDismissed(): boolean { return this.data.placementDismissed; }
  /** Menutup ajakan tes penempatan (tidak muncul lagi sampai kemajuan diatur ulang). */
  dismissPlacement(): void {
    this.segarkan();
    this.data.placementDismissed = true;
    this.save();
  }

  // MARK: Ulangan kosakata

  /** Jadwal ulangan per kata. */
  get vocab(): Readonly<Record<string, JadwalKata>> { return this.data.vocab; }

  /** Kartu yang menunggu: yang jatuh tempo dulu, lalu kata baru sebanyak sisa jatah hari ini. */
  vocabWaiting<T extends { word: string; py: string }>(words: readonly T[]): T[] {
    const sekarang = this.clock().getTime();
    const jadwal = (w: T): JadwalKata | undefined => {
      const id = idKata(w.word, w.py);
      return Object.hasOwn(this.data.vocab, id) ? this.data.vocab[id] : undefined;
    };
    const tempo = words
      .flatMap((w) => { const j = jadwal(w); return j && j.due <= sekarang ? [{ w, due: j.due }] : []; })
      .sort((a, b) => a.due - b.due)
      .map((x) => x.w);
    const jatah = Math.max(0, KATA_BARU_PER_HARI - Object.values(this.data.vocab).filter((j) => j.first === this.todayKey).length);
    return [...tempo, ...words.filter((w) => !jadwal(w)).slice(0, jatah)];
  }

  /** Menilai satu kartu: jadwal ulang dan hari beruntun, tanpa XP. */
  reviewVocab(id: string, nilai: Penilaian): void {
    this.segarkan();
    const sekarang = this.clock().getTime();
    const lama = Object.hasOwn(this.data.vocab, id) ? this.data.vocab[id]! : { box: 0, due: sekarang, first: this.todayKey };
    this.data.vocab[id] = { ...jadwalBerikut(lama.box, nilai, sekarang), first: lama.first };
    this.updateStreak();
    this.save();
  }

  // MARK: Video Call

  /** Topik panggilan ini pernah diselesaikan. */
  callDone(topicId: string): boolean { return this.data.callsDone.includes(topicId); }

  sudahDisimak(id: string): boolean { return this.data.listened?.includes(id) ?? false; }

  /** Percakapan Menyimak pertama kali diputar sampai habis: dicatat dan diberi 5 XP. */
  catatSimak(id: string): void {
    this.segarkan();
    if (this.sudahDisimak(id)) return;
    this.data.listened = [...(this.data.listened ?? []), id];
    this.addXP(5);
  }

  /** Mencatat panggilan pertama yang selesai untuk satu topik. */
  finishCall(topicId: string): void {
    this.segarkan();
    if (this.callDone(topicId)) return;
    this.data.callsDone.push(topicId);
    this.save();
  }

  /** Babak untuk dilanjutkan (2-5), atau null bila mulai dari babak 1. */
  storyChapter(topicId: string): number | null { return this.data.stories[topicId]?.next ?? null; }

  /** Cerita topik ini pernah tamat. */
  storyFinished(topicId: string): boolean { return this.data.stories[topicId]?.done ?? false; }

  /** Dipanggil begitu satu babak (1-5) selesai. Babak 5 berarti tamat. */
  finishStoryChapter(topicId: string, chapter: number): void {
    this.segarkan();
    if (!Number.isInteger(chapter) || chapter < 1 || chapter > JUMLAH_BABAK) return;
    const done = this.storyFinished(topicId) || chapter === JUMLAH_BABAK;
    this.data.stories[topicId] = { next: chapter < JUMLAH_BABAK ? chapter + 1 : null, done };
    this.save();
  }

  /** Terbuka bila topik ini atau sebelumnya sudah selesai, atau ada pelajaran di unitnya yang lulus. Yang pertama selalu terbuka. */
  isCallUnlocked(topics: readonly { id: string; unitId: string | null }[], index: number, course: Course): boolean {
    const t = topics[index]!;
    if (this.data.freeMode || index === 0 || this.callDone(t.id) || this.callDone(topics[index - 1]!.id)) return true;
    const unit = course.sections.flatMap((s) => s.units).find((u) => u.id === t.unitId);
    return unit ? unit.lessons.some((l) => this.isPassed(l.id)) : true;
  }

  /** Latihan bercerita terbuka berurutan: yang pertama selalu terbuka, berikutnya setelah yang sebelumnya selesai. */
  isStoryUnlocked(ids: readonly string[], index: number): boolean {
    return this.data.freeMode || index === 0 || this.callDone(ids[index]!) || this.callDone(ids[index - 1]!);
  }

  // MARK: Hari beruntun

  /** Dipanggil oleh kegiatan belajar yang tidak memberi XP (mis. latihan), atau sebelum XP-nya diterima. */
  recordStudy(): void {
    this.segarkan();
    this.updateStreak();
    this.save();
  }

  /** Hari beruntun yang tampil: 0 bila kemarin tidak belajar. */
  get displayStreak(): number {
    const diff = this.daysSinceStudy();
    if (diff === null) return 0;
    return diff <= 1 ? this.data.streak : 0;
  }

  /** Hari beruntun naik bila belajar kemarin, kembali ke 1 bila terputus; satu hari dihitung sekali. */
  private updateStreak(): void {
    const diff = this.daysSinceStudy();
    if (diff !== null) {
      if (diff === 1) this.data.streak += 1;
      else if (diff > 1) this.data.streak = 1;
      if (this.data.streak === 0) this.data.streak = 1;
      // Terbang ke zona yang masih "kemarin": hari itu jangan dihitung dua kali.
      if (diff === -1) return;
    } else {
      this.data.streak = 1;
    }
    this.data.lastStudyKey = this.todayKey;
  }

  /** Selisih tanggal hari ini dan tanggal belajar terakhir. Memakai tanggalnya, bukan jamnya, supaya pindah zona waktu tidak mengubah hari. */
  private daysSinceStudy(): number | null {
    const last = this.data.lastStudyKey === null ? null : dayNumber(this.data.lastStudyKey);
    const today = dayNumber(this.todayKey);
    return last === null || today === null ? null : today - last;
  }

  /** Tanggal hari ini menurut zona waktu perangkat. */
  private get todayKey(): string { return dayKey(this.clock(), this.timeZone()); }

  // MARK: Atur ulang dan simpan

  /** Menghapus seluruh kemajuan. Nama, bahasa, mode bebas, dan pengaturan tampilan/suara dipertahankan (sama dengan iOS). */
  resetAll(): void {
    this.segarkan();
    const { userName, chineseName, language, freeMode, dailyGoal, soundEffects, showPinyin, reminderOn, reminderMinutes } = this.data;
    this.data = { ...defaultProgress(), userName, chineseName, language, freeMode, dailyGoal, soundEffects, showPinyin, reminderOn, reminderMinutes };
    this.store.clearBackups();
    this.save();
  }

  /** Salinan seluruh data kemajuan (untuk ekspor cadangan). Mengubah salinan tidak mengubah kemajuan. */
  snapshot(): ProgressData {
    return JSON.parse(JSON.stringify(this.data)) as ProgressData;
  }

  /** Mengganti seluruh kemajuan dengan `data` (hasil `validateProgress`, mis. dari berkas cadangan). */
  replaceAll(data: ProgressData): void {
    this.segarkan();
    this.data = JSON.parse(JSON.stringify(data)) as ProgressData;
    this.save();
  }

  /** Menulis ke penyimpanan lalu memberi tahu pendengar. */
  private save(): void {
    this.saveOk = this.store.save(this.data);
    this.beritahu();
  }

  private beritahu(): void {
    for (const l of [...this.listeners]) l();
  }
}
