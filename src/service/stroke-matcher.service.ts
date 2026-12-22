// Menilai goresan jari terhadap garis tengah goresan contoh, port `StrokeMatcher` di iOS dengan angka yang sama.
// Semua titik dalam kotak 1024 x 1024 dengan y ke bawah.
import type { Titik } from '@base/entity/kamus.model';
import { jarak, panjangGaris } from '@base/helper/util/goresan.util';

/** Mengambil ulang titik dengan jarak sama rata sepanjang garis. */
export function ambilUlang(p: readonly Titik[], n: number): Titik[] {
  const pertama = p[0] ?? { x: 0, y: 0 };
  const total = panjangGaris(p);
  if (p.length < 2 || total <= 0) return Array.from({ length: n }, () => pertama);
  const langkah = total / (n - 1);
  const hasil = [pertama];
  let kumpul = 0;
  let sebelum = pertama;
  let i = 1;
  while (i < p.length && hasil.length < n) {
    const d = jarak(sebelum, p[i]!);
    if (kumpul + d >= langkah && d > 0) {
      const r = (langkah - kumpul) / d;
      const q = { x: sebelum.x + r * (p[i]!.x - sebelum.x), y: sebelum.y + r * (p[i]!.y - sebelum.y) };
      hasil.push(q);
      sebelum = q;
      kumpul = 0;
    } else {
      kumpul += d;
      sebelum = p[i]!;
      i++;
    }
  }
  while (hasil.length < n) hasil.push(p[p.length - 1]!);
  return hasil;
}

/** Median di bawah panjang ini terlalu pendek untuk dibandingkan bentuk dan panjangnya. */
const MEDIAN_PENDEK = 40;

/** Sentuhan saja, bukan goresan (tidak dinilai). Batasnya mengecil bila median goresannya sendiri sangat pendek. */
export function terlaluPendek(pelajar: readonly Titik[], median: readonly Titik[]): boolean {
  return panjangGaris(pelajar) <= Math.min(20, panjangGaris(median) / 2);
}

/** Goresan dianggap benar bila bentuk, posisi, dan arahnya cukup dekat. */
export function goresanCocok(pelajar: readonly Titik[], median: readonly Titik[]): boolean {
  if (pelajar.length < 2 || median.length < 2) return false;
  const lu = panjangGaris(pelajar);
  const lm = panjangGaris(median);
  if (terlaluPendek(pelajar, median)) return false;
  const n = 24;
  const u = ambilUlang(pelajar, n);
  // Titik kecil, atau data rusak (黧 goresan 1, 瀝 goresan 6) yang bentuk di layarnya jauh lebih panjang daripada
  // mediannya: cukup goresan yang tidak kepanjangan dan lewat di dekatnya, arah bebas.
  if (lm < MEDIAN_PENDEK) {
    const tengah = ambilUlang(median, 3)[1]!;
    return lu < 400 && u.some((t) => jarak(t, tengah) < 100);
  }
  const m = ambilUlang(median, n);
  const rata = u.reduce((j, a, i) => j + jarak(a, m[i]!), 0) / n;
  const awal = jarak(u[0]!, m[0]!);
  const akhir = jarak(u[n - 1]!, m[n - 1]!);
  const du = { x: u[n - 1]!.x - u[0]!.x, y: u[n - 1]!.y - u[0]!.y };
  const dm = { x: m[n - 1]!.x - m[0]!.x, y: m[n - 1]!.y - m[0]!.y };
  const cos = (du.x * dm.x + du.y * dm.y) / Math.max(1, Math.hypot(du.x, du.y) * Math.hypot(dm.x, dm.y));
  const banding = lu / Math.max(lm, 1);
  // Arah tidak dinilai pada goresan tertutup (lingkaran ゜: awal bertemu akhir).
  const bebasArah = jarak(m[0]!, m[n - 1]!) < 0.2 * lm;
  // Goresan pendek gampang miring, jadi cukup tidak berlawanan arah.
  const searah = bebasArah || cos > (lm < 120 ? 0 : 0.35);
  return rata < 190 && awal < 260 && akhir < 280 && searah && banding > 0.3 && banding < 2.8;
}

/** Rata-rata jarak antara titik-titik seurutan dua goresan. */
function jarakRata(a: readonly Titik[], b: readonly Titik[]): number {
  const n = 24;
  const v = ambilUlang(b, n);
  return ambilUlang(a, n).reduce((j, t, i) => j + jarak(t, v[i]!), 0) / n;
}

/**
 * Goresan pada giliran ke-`ke`: cocok dengan mediannya, dan tidak jelas lebih cocok dengan goresan lain yang belum
 * dibuat (urutan salah). "Jelas" = jaraknya kurang dari setengah, supaya goresan benar yang agak bergeser tetap lolos.
 */
export function goresanSesuai(pelajar: readonly Titik[], medians: readonly (readonly Titik[])[], ke: number): boolean {
  const median = medians[ke];
  if (!median || !goresanCocok(pelajar, median)) return false;
  const kini = jarakRata(pelajar, median);
  return !medians.slice(ke + 1).some((lain) => {
    const r = jarakRata(pelajar, lain);
    return r < kini * 0.5 && kini - r > 15 && goresanCocok(pelajar, lain);
  });
}
