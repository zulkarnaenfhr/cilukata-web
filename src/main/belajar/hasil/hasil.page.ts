// Layar hasil sesudah pelajaran selesai: XP, ketepatan, waktu, dan konfeti. Padanan `LessonCompleteView` iOS.
import { el } from '@base/helper/util/dom.util';
import { ikon } from '@base/components/ikon.component';
import { tombol } from '@base/components/komponen.component';
import { panda } from '@base/components/panda.component';
import { WARNA } from '@base/helper/constants/tema.constants';

/** Judul layar hasil. */
export function judulHasil(sempurna: boolean, latihan = false): string {
  if (sempurna) return 'Semua ketahuan!';
  return latihan ? 'Latihan selesai.' : 'Selesai. Kata barumu bertambah.';
}

/** Lama belajar "m:dd". */
export function formatWaktu(detik: number): string {
  const d = Math.max(0, Math.round(detik));
  return `${Math.floor(d / 60)}:${String(d % 60).padStart(2, '0')}`;
}

/** Bahan layar hasil. */
export interface BahanHasil {
  /** XP yang didapat; null untuk sesi tanpa XP. */
  xp: number | null;
  ketepatan: number;
  detik: number;
  sempurna: boolean;
  onLanjut: () => void;
}

/** Satu kotak statistik. */
function kotak(judul: string, nilai: string, namaIkon: string, kelasLingkar: string): HTMLElement {
  return el('div', { kelas: 'kartu hasil__kotak', role: 'group', 'aria-label': `${judul} ${nilai}` },
    el('span', { kelas: `hasil__lingkar ${kelasLingkar}`, 'aria-hidden': 'true' }, ikon(namaIkon, 16)),
    el('span', { kelas: 'hasil__nilai', 'aria-hidden': 'true' }, nilai),
    el('span', { kelas: 'hasil__label', 'aria-hidden': 'true' }, judul));
}

/** Konfeti sederhana dari elemen kecil yang jatuh (mati bila gerakan dikurangi, lewat CSS). */
function konfeti(): HTMLElement {
  const warna = [WARNA.aksi, WARNA.pilihan, WARNA.benar, WARNA.salah, WARNA.headphone];
  const akar = el('div', { kelas: 'konfeti', 'aria-hidden': 'true' });
  for (let i = 0; i < 28; i++) {
    const k = el('i', { style: `left:${(i * 37) % 100}%;animation-delay:${((i * 13) % 10) / 10}s;--warna-konfeti:${warna[i % warna.length]}` });
    akar.appendChild(k);
  }
  return akar;
}

/** Membuat layar hasil. */
export function layarHasil(b: BahanHasil, latihan = false): HTMLElement {
  const judul = el('h1', { kelas: 'judul judul--besar', tabindex: -1 }, judulHasil(b.sempurna, latihan));
  const statistik = el('div', { kelas: 'hasil__statistik' });
  if (b.xp !== null) statistik.appendChild(kotak('XP', String(b.xp), 'petir', 'hasil__lingkar--aksi'));
  statistik.appendChild(kotak('Akurasi', `${b.ketepatan}%`, 'sasaran', 'hasil__lingkar--benar'));
  statistik.appendChild(kotak('Waktu', formatWaktu(b.detik), 'jam', 'hasil__lingkar--pilihan'));
  return el('div', { kelas: 'hasil' },
    el('div', { kelas: 'hasil__panda' }, panda(140, 'senang')), judul, statistik,
    tombol('Lanjut', { onKlik: b.onLanjut }), konfeti());
}
