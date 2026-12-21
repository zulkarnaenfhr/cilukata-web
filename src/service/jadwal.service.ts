// Jadwal pengulangan berjarak (kotak Leitner), dipakai kartu hafalan dan ulangan kosakata.
// Padanan `LibraryStore.schedule` di iOS; angkanya sama persis (diuji terhadap keluaran Swift asli).

/** Penilaian diri saat mengulang kartu: lupa (`again` di iOS), sulit (`hard`), ingat (`good`). */
export type Penilaian = 'lupa' | 'sulit' | 'ingat';

/** Jeda tiap kotak (hari). */
export const JEDA_KOTAK = [0, 1, 3, 7, 16, 35, 90] as const;

/** Satu hari dalam milidetik. */
const HARI = 86_400_000;

/** Kotak dan waktu jatuh tempo berikutnya (md) menurut penilaian pada saat `sekarang` (md). */
export function jadwalBerikut(kotak: number, nilai: Penilaian, sekarang: number): { box: number; due: number } {
  const terakhir = JEDA_KOTAK.length - 1;
  if (nilai === 'lupa') return { box: 0, due: sekarang + 60_000 };
  if (nilai === 'sulit') {
    const box = Math.min(Math.max(1, kotak), terakhir);
    return { box, due: sekarang + JEDA_KOTAK[box]! * HARI * 0.5 };
  }
  const box = Math.min(kotak + 1, terakhir);
  return { box, due: sekarang + JEDA_KOTAK[box]! * HARI };
}
