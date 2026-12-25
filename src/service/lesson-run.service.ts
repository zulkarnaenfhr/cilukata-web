// Jalannya satu sesi latihan: antrean soal, soal salah diulang sekali di akhir, XP, dan penyimpanan.
// Padanan `LessonRun` di LessonView.swift iOS (aturannya sama persis). Tanpa tampilan, jadi bisa dites sendiri.
import type { Exercise, Lesson } from '@base/entity/course.model';
import { isGraded, isRecorded } from '@base/entity/course.model';
import { adapted } from './grading.service';
import type { ProgressStore } from './progress-store.service';

/** Jenis sesi. Hanya `lesson` yang memberi XP dan menandai pelajaran selesai. */
export type SessionKind = 'lesson' | 'review' | 'warmup' | 'exam' | 'placement';

/** Bagian ProgressStore yang dipakai sesi (supaya tes cukup memberi tiruan kecil). */
export type RunProgress = Pick<ProgressStore, 'noteAnswer'>;
/** Bagian ProgressStore yang dipakai saat menyimpan hasil pelajaran. */
export type RunSaver = Pick<ProgressStore, 'finish'>;

/** Satu tempat di antrean. `uid` membedakan soal yang sama saat muncul lagi sebagai ulangan. */
interface Item {
  uid: number;
  exercise: Exercise;
}

/** Jalannya satu pelajaran (atau latihan, pemanasan, ujian, tes penempatan). */
export class LessonRun {
  readonly kind: SessionKind;
  /** Kunci soal yang dijawab salah, untuk "bagian lemah" ujian. */
  readonly missed: string[] = [];
  private items: Item[];
  private index = 0;
  private correct = 0;
  private wrong = 0;
  private done = false;
  /** Nilainya dikunci saat pelajaran dibuka: setelah tersimpan, pelajaran ini sudah terhitung selesai. */
  private readonly practice: boolean;
  /** Soal yang sudah berupa ulangan (tidak diulang lagi). */
  private readonly retried = new Set<number>();
  /** Pengganti soal ujian yang terbuang. */
  private reserve: Exercise[];
  /** Jumlah soal tanpa ulangan soal yang salah. */
  private baseCount: number;
  /** Soal yang sudah tuntas (benar, dilewati, atau kartu materi). */
  private doneCount = 0;
  private saved = false;
  private nextUid = 0;

  /**
   * Menyiapkan antrean soal, disesuaikan dengan pengaturan dengar/bicara.
   * @param practice true bila pelajaran ini sudah pernah selesai (ulangan: XP lebih kecil)
   * @param listeningOff soal dengar diubah menjadi soal baca atau dilewati
   * @param speakingOff soal bicara dilewati
   * @param kind jenis sesi
   * @param reserve soal cadangan (ujian) bila ada soal yang terbuang
   */
  constructor(exercises: readonly Exercise[], practice: boolean, listeningOff: boolean, speakingOff: boolean, kind: SessionKind = 'lesson', reserve: readonly Exercise[] = []) {
    const converted = exercises.map((e) => adapted(e, listeningOff, speakingOff)).filter((e): e is Exercise => e !== null);
    // Jangan sampai pelajaran kosong: bila semua soal dinilai hilang, pakai versi asli.
    // Hanya untuk pelajaran: sesi lain sudah disaring sebelum dibuka.
    const queue = kind !== 'lesson' || converted.some(isGraded) ? converted : [...exercises];
    this.items = queue.map((exercise) => this.item(exercise));
    this.baseCount = queue.length;
    this.practice = practice;
    this.kind = kind;
    this.reserve = [...reserve];
  }

  /** Membuat tempat antrean baru dengan uid unik. */
  private item(exercise: Exercise): Item {
    return { uid: this.nextUid++, exercise };
  }

  /** Antrean saat ini (termasuk ulangan yang sudah ditambahkan). */
  get queue(): readonly Exercise[] { return this.items.map((i) => i.exercise); }
  /** Posisi soal saat ini di antrean. */
  get position(): number { return this.index; }
  /** Soal saat ini; undefined bila sesi sudah selesai. */
  get current(): Exercise | undefined { return this.done ? undefined : this.items[this.index]?.exercise; }
  /** True bila semua soal sudah dilalui. */
  get finished(): boolean { return this.done; }
  /** Jumlah jawaban benar (termasuk ulangan). */
  get correctCount(): number { return this.correct; }
  /** Jumlah jawaban salah (termasuk ulangan). */
  get mistakes(): number { return this.wrong; }

  /** Soal saat ini belum pernah diulang, jadi bila salah akan muncul sekali lagi di akhir. */
  get willRetry(): boolean {
    if (this.kind !== 'lesson' && this.kind !== 'review') return false;
    const item = this.items[this.index];
    return !this.done && item !== undefined && !this.retried.has(item.uid);
  }

  /** Latihan dan ujian baru terhitung untuk hari beruntun bila ada yang dijawab. */
  get countsForStreak(): boolean {
    switch (this.kind) {
      case 'lesson': return true;
      case 'review':
      case 'exam': return this.correct + this.wrong > 0;
      default: return false;
    }
  }

  /** Kemajuan 0..1 untuk batang kemajuan. */
  /** Soal ke berapa dari berapa (soal ulangan tidak menambah hitungan). */
  get counter(): { ke: number; dari: number } { return { ke: Math.min(this.doneCount + 1, this.baseCount), dari: this.baseCount }; }

  get progress(): number { return this.baseCount === 0 ? 0 : this.doneCount / this.baseCount; }

  /** XP sesi: 10 (5 bila ulangan) ditambah 5 bila tanpa salah. */
  get earnedXP(): number { return (this.practice ? 5 : 10) + (this.wrong === 0 ? 5 : 0); }

  /** Ketepatan dalam persen; 100 bila belum ada yang dijawab. */
  get accuracy(): number {
    const attempts = this.correct + this.wrong;
    return attempts === 0 ? 100 : Math.round((this.correct / attempts) * 100);
  }

  /**
   * Mencatat hasil jawaban. Soal yang salah diulang sekali di akhir dan masuk buku kesalahan.
   * @param progress bila diberikan, hasil dicatat di buku kesalahan
   */
  answer(correct: boolean, progress?: RunProgress): void {
    const item = this.items[this.index];
    if (this.done || !item) return;
    const ex = item.exercise;
    if (isRecorded(ex) && ex.key !== undefined) {
      // Benar pada ulangan sesudah barusan salah belum membuktikan apa-apa.
      // Tes penempatan tidak menyentuh buku kesalahan.
      if (this.kind !== 'placement' && !(correct && this.retried.has(item.uid))) progress?.noteAnswer(ex.key, correct);
      if (!correct) this.missed.push(ex.key);
    }
    if (correct) {
      this.correct += 1;
      this.doneCount += 1;
    } else {
      this.wrong += 1;
      if (this.willRetry) {
        const again = this.item(ex);
        this.retried.add(again.uid);
        this.items.push(again);
      } else {
        this.doneCount += 1;
      }
    }
  }

  /** Pindah ke soal berikutnya. */
  advance(): void {
    const item = this.items[this.index];
    if (this.done || !item) return;
    if (!isGraded(item.exercise)) this.doneCount += 1;
    this.step();
  }

  /**
   * Pelajar tidak bisa mendengar atau berbicara: ubah atau lewati soal ini dan sisanya.
   * Di ujian, soal yang tidak bisa diubah diganti dari cadangan selama masih ada.
   */
  skip(listeningOff: boolean, speakingOff: boolean): void {
    const item = this.items[this.index];
    if (this.done || !item) return;
    const rest = this.items.slice(this.index + 1);
    const spare = this.reserve.map((e) => adapted(e, listeningOff, speakingOff)).filter((e): e is Exercise => e !== null);
    /** Versi pengganti soal yang tidak bisa dikerjakan; uid dipertahankan agar status ulangan tidak hilang. */
    const replaced = (i: Item): Item | null => {
      const a = adapted(i.exercise, listeningOff, speakingOff);
      if (a !== null) return { uid: i.uid, exercise: a };
      const s = spare.shift();
      return s === undefined ? null : this.item(s);
    };
    const converted = replaced(item);
    const adaptedRest = rest.map(replaced).filter((i): i is Item => i !== null);
    this.reserve = spare;
    this.baseCount -= rest.length - adaptedRest.length;
    this.items = [...this.items.slice(0, this.index), converted ?? item, ...adaptedRest];
    if (converted === null) {
      this.doneCount += 1; // soal saat ini dianggap tuntas (dilewati)
      this.step();
    }
  }

  /** Menyimpan tepat sekali, walau tombolnya diketuk berkali-kali. Hanya untuk sesi pelajaran. */
  save(lesson: Pick<Lesson, 'id'>, progress: RunSaver): void {
    if (this.kind !== 'lesson' || this.saved) return;
    this.saved = true;
    progress.finish(lesson, this.earnedXP);
  }

  /** Maju satu langkah atau tandai selesai. */
  private step(): void {
    if (this.index + 1 >= this.items.length) this.done = true;
    else this.index += 1;
  }
}
