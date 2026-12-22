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

/** Goresan dianggap benar bila bentuk, posisi, dan arahnya cukup dekat. */
export function goresanCocok(pelajar: readonly Titik[], median: readonly Titik[]): boolean {
  if (pelajar.length < 2 || median.length < 2) return false;
  const lu = panjangGaris(pelajar);
  const lm = panjangGaris(median);
  if (lu <= 20) return false;
  const n = 24;
  const u = ambilUlang(pelajar, n);
  const m = ambilUlang(median, n);
  const rata = u.reduce((j, a, i) => j + jarak(a, m[i]!), 0) / n;
  const awal = jarak(u[0]!, m[0]!);
  const akhir = jarak(u[n - 1]!, m[n - 1]!);
  const du = { x: u[n - 1]!.x - u[0]!.x, y: u[n - 1]!.y - u[0]!.y };
  const dm = { x: m[n - 1]!.x - m[0]!.x, y: m[n - 1]!.y - m[0]!.y };
  const cos = (du.x * dm.x + du.y * dm.y) / Math.max(1, Math.hypot(du.x, du.y) * Math.hypot(dm.x, dm.y));
  const banding = lu / Math.max(lm, 1);
  // Goresan tertutup (lingkaran ゜): awal dan akhirnya bertemu, jadi tidak punya arah.
  const tertutup = jarak(m[0]!, m[n - 1]!) < 0.2 * lm;
  return rata < 190 && awal < 260 && akhir < 280 && (tertutup || lm < 120 || cos > 0.35) && banding > 0.3 && banding < 2.8;
}
