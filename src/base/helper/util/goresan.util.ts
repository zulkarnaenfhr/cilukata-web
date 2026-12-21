// Hitungan kecil untuk goresan (koordinat 1024, y ke bawah): panjang, path garis, dan lama animasi.
import type { Titik } from '@base/entity/kamus.model';

/** Jarak dua titik. */
export const jarak = (a: Titik, b: Titik): number => Math.hypot(a.x - b.x, a.y - b.y);

/** Panjang garis. */
export const panjangGaris = (p: readonly Titik[]): number => p.slice(1).reduce((j, t, i) => j + jarak(p[i]!, t), 0);

/** Path SVG garis lurus melalui semua titik. */
export const pathGaris = (p: readonly Titik[]): string => p.map((t, i) => `${i ? 'L' : 'M'}${t.x} ${t.y}`).join('');

/**
 * Path SVG bentuk goresan dari garis tengahnya: pita selebar `lebar` di kedua sisi garis, ujungnya tegak lurus garis.
 * Dipakai untuk goresan Jepang (data KanjiVG hanya menyimpan garis tengah). Kosong bila kurang dari dua titik.
 */
export function pathPita(p: readonly Titik[], lebar: number): string {
  if (p.length < 2) return '';
  const kiri: Titik[] = [];
  const kanan: Titik[] = [];
  p.forEach((t, i) => {
    const a = p[Math.max(0, i - 1)]!;
    const b = p[Math.min(p.length - 1, i + 1)]!;
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const panjang = Math.hypot(dx, dy) || 1;
    const nx = (-dy / panjang) * (lebar / 2);
    const ny = (dx / panjang) * (lebar / 2);
    kiri.push({ x: t.x + nx, y: t.y + ny });
    kanan.push({ x: t.x - nx, y: t.y - ny });
  });
  return `${pathGaris([...kiri, ...kanan.reverse()])}Z`;
}

/** Lama animasi satu goresan (detik), sebanding panjangnya, sama dengan iOS. */
export const lamaGoresan = (median: readonly Titik[]): number => 0.25 + panjangGaris(median) / 1400;
