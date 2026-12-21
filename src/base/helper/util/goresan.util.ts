// Hitungan kecil untuk goresan (koordinat 1024, y ke bawah): panjang, path garis, dan lama animasi.
import type { Titik } from '@base/entity/kamus.model';

/** Jarak dua titik. */
export const jarak = (a: Titik, b: Titik): number => Math.hypot(a.x - b.x, a.y - b.y);

/** Panjang garis. */
export const panjangGaris = (p: readonly Titik[]): number => p.slice(1).reduce((j, t, i) => j + jarak(p[i]!, t), 0);

/** Path SVG garis lurus melalui semua titik. */
export const pathGaris = (p: readonly Titik[]): string => p.map((t, i) => `${i ? 'L' : 'M'}${t.x} ${t.y}`).join('');

/** Lama animasi satu goresan (detik), sebanding panjangnya, sama dengan iOS. */
export const lamaGoresan = (median: readonly Titik[]): number => 0.25 + panjangGaris(median) / 1400;
