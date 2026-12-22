// Topik Video Call dan pemilihan mesin percakapan. Padanan `CallTopic`, `CallPlan`, dan `makeEngine` di iOS,
// tanpa cabang AI: semuanya berjalan di perangkat.
import type { AppLanguage } from '@base/entity/app-language.model';
import type { Course } from '@base/entity/course.model';
import type { LearnerName } from '@base/entity/learner-name.model';
import { TOPIK_BEBAS, type CeritaInggris, type CeritaPanjang, type DataPanggilan, type MesinPercakapan, type Tokoh, type Topik } from '@base/entity/panggilan.model';
import type { PinyinTable } from '@base/entity/pinyin-table.model';
import { pesan } from '@base/helper/message/id.message';
import { label } from '@base/helper/message/label.message';
import { StoryConversation } from './bercerita.service';
import { NaskahPercakapan } from './naskah-percakapan.service';
import { ObrolanBebas } from './obrolan-bebas.service';
import { SpeechGrader } from './speech-grader.service';

/** XP per jawaban dan batas per telepon (sama dengan iOS). */
export const XP_PER_JAWABAN = 3;
export const XP_MAKS = 30;
/** Banyaknya jawaban supaya telepon yang diakhiri sendiri tetap dihitung selesai. */
export const JAWABAN_SELESAI = 3;

/** XP satu telepon. */
export function xpPanggilan(jawaban: number): number {
  return Math.min(XP_MAKS, jawaban * XP_PER_JAWABAN);
}

/** Topik obrolan bebas. */
export function topikBebas(): Topik {
  return { id: TOPIK_BEBAS, judul: pesan('panggilan.bebas.judul'), keterangan: pesan('panggilan.bebas.keterangan'), unitId: null, percakapan: [] };
}

/** Topik dari unit materi yang punya percakapan (minimal dua baris). Materi sudah disaring menurut mode. */
export function topikDariKursus(course: Course): Topik[] {
  return course.sections.flatMap((s) => s.units.flatMap((u) => {
    const percakapan = u.lessons.flatMap((l) => l.exercises)
      .filter((e) => e.type === 'dialog' && (e.lines?.length ?? 0) >= 2)
      .map((e) => e.lines!);
    if (percakapan.length === 0) return [];
    return [{ id: u.id, judul: label(u.subtitle), keterangan: `${label(u.title)} · ${label(s.title)}`, unitId: u.id, percakapan }];
  }));
}

/** Topik latihan bercerita. */
export function topikBercerita(c: CeritaInggris): Topik {
  return { id: c.id, judul: label(c.judul), keterangan: pesan('panggilan.bercerita.keterangan', { kemampuan: label(c.kemampuan) }), unitId: null, percakapan: [] };
}

/** Pilihan babak untuk topik bercerita panjang, urut dari yang utama. Satu pilihan berarti tanpa lembar pilihan. */
export function pilihanBabak(tersimpan: number | null): number[] {
  return tersimpan === null ? [1] : [tersimpan, 1];
}

/** Bahan untuk membuat mesin percakapan. */
export interface BahanMesin {
  tokoh: Tokoh;
  topik: Topik;
  bahasa: AppLanguage;
  pelajar: LearnerName;
  data: DataPanggilan;
  tabel: PinyinTable;
  /** Mode Anak (atau belum memilih mode). */
  dibatasi: boolean;
  /** Cerita panjang topik ini, bila ada, dan babak awalnya. */
  cerita?: CeritaPanjang;
  babak?: number;
  kocok: <T>(d: readonly T[]) => T[];
  acak?: () => number;
}

/** Memilih mesin: cerita panjang, latihan bercerita, obrolan bebas, atau naskah percakapan unit. */
export function buatMesin(b: BahanMesin): MesinPercakapan {
  if (b.cerita) return new NaskahPercakapan(b);
  const bercerita = b.data.ceritaInggris.find((c) => c.id === b.topik.id);
  if (bercerita) return new StoryConversation(bercerita, { data: b.data, penilai: new SpeechGrader(b.tabel) });
  // Obrolan bebas berpola hanya Mandarin dan hanya Mode Dewasa, sama dengan iOS tanpa AI.
  if (!b.dibatasi && b.topik.percakapan.length === 0 && b.bahasa === 'mandarin') return new ObrolanBebas(b);
  return new NaskahPercakapan(b);
}
