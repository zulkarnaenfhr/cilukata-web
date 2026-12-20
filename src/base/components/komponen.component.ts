// Komponen kecil yang dipakai banyak layar: tombol, lencana, batang kemajuan, tombol suara.
import type { SpeechPort } from '@base/entity/speech-port.model';
import { el, tambah, type Anak } from '@base/helper/util/dom.util';
import { ikon } from './ikon.component';

/** Gaya tombol: utama (kuning), kedua (putih), berbahaya (putih bergaris merah). */
export type GayaTombol = 'utama' | 'kedua' | 'berbahaya';

/** Pilihan membuat tombol. */
export interface PilihanTombol {
  gaya?: GayaTombol;
  /** Nama untuk pembaca layar bila isi tombol tidak cukup jelas. */
  label?: string;
  /** Ikon di depan teks. */
  ikon?: string;
  disabled?: boolean;
  onKlik?: (e: MouseEvent) => void;
}

/** Tombol bergaya aplikasi (tinggi minimal 52 px lewat CSS). */
export function tombol(isi: Anak, pilihan: PilihanTombol = {}): HTMLButtonElement {
  const b = el('button', {
    type: 'button',
    kelas: `btn btn--${pilihan.gaya ?? 'utama'}`,
    'aria-label': pilihan.label,
    disabled: pilihan.disabled,
  });
  if (pilihan.ikon) tambah(b, ikon(pilihan.ikon, 20));
  tambah(b, isi);
  if (pilihan.onKlik) b.addEventListener('click', pilihan.onKlik);
  return b;
}

/** Warna lencana. */
export type GayaLencana = 'pilihan' | 'benar' | 'hadiah' | 'nonaktif';

/** Lencana kecil: status, hadiah, atau tingkat. */
export function lencana(teks: string, gaya: GayaLencana = 'pilihan', namaIkon?: string): HTMLElement {
  return el('span', { kelas: `lencana lencana--${gaya}` }, namaIkon ? ikon(namaIkon, 14) : null, teks);
}

/** Batang kemajuan. `ubah` menggeser isinya tanpa membuat ulang. */
export function batangKemajuan(nilai = 0, warna: 'benar' | 'aksi' = 'benar'): { el: HTMLElement; ubah: (nilai: number) => void } {
  const isi = el('div', { kelas: 'batang__isi' });
  const batang = el('div', { kelas: `batang batang--${warna}`, role: 'progressbar', 'aria-label': 'Kemajuan', 'aria-valuemin': 0, 'aria-valuemax': 100 }, isi);
  const ubah = (v: number): void => {
    const persen = Math.round(Math.min(1, Math.max(0, v)) * 100);
    batang.setAttribute('aria-valuenow', String(persen));
    batang.setAttribute('aria-valuetext', `${persen} persen`);
    isi.style.width = `${Math.max(persen, 4)}%`;
  };
  ubah(nilai);
  return { el: batang, ubah };
}

/** Pilihan tombol suara. */
export interface PilihanSuara {
  /** Sisi tombol dalam px (minimal 44). */
  ukuran?: number;
  /** Kecepatan lambat. */
  pelan?: boolean;
  /** Kode bahasa untuk suara ("zh-CN" atau "en-US"); bila kosong ditentukan dari teksnya. */
  bahasa?: string;
}

/** Tombol pengeras suara yang membaca teks dengan keras (dari ketukan pengguna, supaya diizinkan browser). */
export function tombolSuara(speech: SpeechPort, teks: string, pilihan: PilihanSuara = {}): HTMLButtonElement {
  const sisi = Math.max(44, pilihan.ukuran ?? 64);
  const b = el('button', {
    type: 'button',
    kelas: 'tombol-suara',
    'aria-label': pilihan.pelan ? 'Putar pelan' : 'Putar audio',
    style: `width:${sisi}px;height:${sisi}px`,
  }, ikon(pilihan.pelan ? 'kura' : 'speaker', Math.round(sisi * 0.42)),
  // Tombol pelan cukup besar diberi keterangan tertulis, karena ikon kura-kura kecil kurang jelas.
  pilihan.pelan && sisi >= 56 ? el('span', { kelas: 'tombol-suara__teks', 'aria-hidden': 'true' }, 'Pelan') : null);
  b.addEventListener('click', () => speech.speak(teks, { pelan: pilihan.pelan, bahasa: pilihan.bahasa }));
  return b;
}

/** Teks yang hanya terbaca pembaca layar. */
export function sembunyi(teks: string): HTMLElement {
  return el('span', { kelas: 'sr-saja' }, teks);
}
