// Penilaian jawaban soal. Padanan ekstensi `Exercise` (penilaian) di Course.swift iOS:
// `isCorrect(choice:)`, `isCorrect(tiles:)`, `isMatch`, `correctAnswerText`, `canBecomeReading`, dan `adapted`.
// Semua fungsi murni (tanpa tampilan dan tanpa penyimpanan) supaya mudah dites.
import type { Exercise } from '@base/entity/course.model';
import { adaKana } from '@base/helper/util/kana.util.mjs';

/** True bila teks memuat huruf Hanzi umum (U+4E00 sampai U+9FFF). Sama dengan pemeriksaan di `Course.swift`. */
export function hasCommonHanzi(text: string): boolean {
  for (const ch of text) {
    const code = ch.codePointAt(0)!;
    if (code >= 0x4e00 && code <= 0x9fff) return true;
  }
  return false;
}

/** True bila teks bertulisan Mandarin atau Jepang (disambung tanpa spasi). */
export function hasAsianScript(text: string): boolean {
  return hasCommonHanzi(text) || adaKana(text);
}

/** Jawaban benar untuk pilihan ganda dan soal dengar: selalu opsi pertama di data (opsi diacak saat tampil). */
export function correctOption(e: Exercise): string | undefined {
  return e.options?.[0];
}

/** Pilihan ganda atau dengar: benar bila yang diketuk sama dengan opsi pertama di data. */
export function isCorrectChoice(e: Exercise, choice: string): boolean {
  const right = correctOption(e);
  return right !== undefined && choice === right;
}

/** Menggabungkan potongan jawaban tanpa spasi supaya bisa dibandingkan (hanya spasi biasa yang dibuang). */
export function normalizeTiles(parts: readonly string[]): string {
  return parts.join('').replaceAll(' ', '');
}

/** Susun kalimat: benar bila rangkaian ubin sama dengan jawaban (spasi diabaikan). Susunan kosong selalu salah. */
export function isCorrectTiles(e: Exercise, tiles: readonly string[]): boolean {
  if (!e.answer || tiles.length === 0) return false;
  return normalizeTiles(tiles) === normalizeTiles(e.answer);
}

/** Pasangkan: benar bila (kiri, kanan) adalah salah satu pasangan di data. */
export function isMatch(e: Exercise, left: string, right: string): boolean {
  return e.pairs?.some((p) => p.length === 2 && p[0] === left && p[1] === right) ?? false;
}

/**
 * Penilai ucapan. Diisi `SpeechGrader` di tugas T15 (bunyi pinyin tanpa nada, homofon dihitung benar).
 * Menerima semua kemungkinan transkripsi dari pengenal suara dan kalimat target.
 */
export type SpeechJudge = (heard: readonly string[], target: string) => boolean;

/**
 * Soal bicara: benar bila `judge` menyatakan ucapan cukup mirip dengan kalimat target (`question`).
 * Jenis soal selain bicara dan soal tanpa kalimat target selalu salah, sama dengan iOS.
 */
export function isCorrectHeard(e: Exercise, heard: readonly string[], judge: SpeechJudge): boolean {
  if (e.type !== 'speak' || e.question === undefined) return false;
  return judge(heard, e.question);
}

/** Teks jawaban benar yang ditampilkan di panel umpan balik ("Ini jawabannya"). Kosong untuk jenis lain. */
export function correctAnswerText(e: Exercise): string {
  switch (e.type) {
    case 'choice':
    case 'listen':
      return [e.options?.[0], e.optionsSub?.[0]].filter((x): x is string => x !== undefined).join(' · ');
    case 'speak':
      return [e.question, e.questionSub].filter((x): x is string => x !== undefined).join(' · ');
    case 'build': {
      // Kalimat Hanzi dan Jepang disambung rapat; kalimat berhuruf Latin diberi spasi antarkata.
      const a = e.answer ?? [];
      return a.join(a.every(hasAsianScript) ? '' : ' ');
    }
    case 'write':
      return (e.answer ?? []).join(' · ');
    default:
      return '';
  }
}

/**
 * Soal "dengar lalu pilih arti" bisa diubah menjadi soal membaca saat suara tidak ada:
 * hanya bila tanpa keterangan opsi, tidak ada opsi berhuruf Hanzi atau kana, dan instruksinya memuat kata "artinya".
 */
export function canBecomeReading(e: Exercise): boolean {
  return (
    e.type === 'listen' &&
    e.optionsSub === undefined &&
    !(e.options ?? []).some(hasAsianScript) &&
    (e.prompt ?? '').includes('artinya')
  );
}

/**
 * Versi soal untuk saat pelajar tidak bisa mendengar atau berbicara.
 * - Soal bicara dilewati (null) bila bicara mati.
 * - Soal dengar menjadi soal pilihan "Apa arti kalimat ini?" bila bisa; kalau tidak, dilewati (null).
 * - Soal lain dikembalikan apa adanya (objek yang sama).
 * `key` tetap sama supaya buku kesalahan mengenali soalnya.
 */
export function adapted(e: Exercise, listeningOff: boolean, speakingOff: boolean): Exercise | null {
  if (speakingOff && e.type === 'speak') return null;
  if (listeningOff && e.type === 'listen') {
    if (!canBecomeReading(e) || e.audio === undefined) return null;
    const reading: Exercise = {
      type: 'choice',
      prompt: 'Apa arti kalimat ini?',
      question: e.audio,
      audio: e.audio,
      options: e.options,
    };
    if (e.explanation !== undefined) reading.explanation = e.explanation;
    if (e.key !== undefined) reading.key = e.key;
    return reading;
  }
  return e;
}
