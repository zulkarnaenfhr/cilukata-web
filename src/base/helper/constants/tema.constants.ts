// Tema aplikasi dari SATU berkas: semua warna dan huruf ada di sini, lalu dipasang sebagai variabel CSS.
// Berkas `app.css` hanya boleh memakai `var(--nama)`; tes memastikan tidak ada kode warna di sana.
// Tampilan "desa": hijau tua, emas, dan bata. Aplikasi iOS masih memakai warna lama (`Theme.swift`).

/** Warna menurut peran (kode heksa). */
export const WARNA = {
  latar: '#FBFBF9',
  kartu: '#FFFFFF',
  teks: '#152A2F',
  teksKedua: '#4C6166',
  /** Tautan, pilihan, dan tab aktif. */
  pilihan: '#0F5257',
  pilihanMuda: '#EDF5F3',
  /** Aksi dan hadiah. Jangan dipakai untuk teks atau ikon di latar terang. */
  aksi: '#E9A23B',
  /** Latar bulat ikon peringatan. */
  aksiMuda: '#F6E3C2',
  benar: '#24733F',
  benarTua: '#175232',
  benarMuda: '#E2F3E6',
  salah: '#A84A34',
  /** Teks di atas `salahMuda` (`salah` kurang kontras di sana). */
  salahTua: '#7E3424',
  salahMuda: '#FBE9E4',
  garis: '#7C918E',
  /** Garis pemisah dan tepi kartu (hiasan). */
  garisMuda: '#DDE4E2',
  /** Tepi tombol bergaris. */
  garisTombol: '#C5D0CD',
  nonaktif: '#E6EBEA',
  teksNonaktif: '#52666A',
  /** Hiasan saja, bukan untuk teks. */
  headphone: '#FF8A1F',
  putih: '#FFFFFF',
  /** Tombol dan bilah yang melayang di atas gambar tempat. */
  bayangan: '#152A2F2E',
  jejak: '#FFFFFF73',
  langitMalam: '#1C2642',
  /** Gambar tokoh Video Call (hiasan). */
  mata: '#2B2B2B',
  mulut: '#7A2E2E',
  lidah: '#FF8A8A',
  pipi: '#FF9EB5',
  bulu: '#2F2F35',
  /** Latar di belakang tokoh Video Call (hiasan): kamar asrama, kafe, kelas, hutan bambu, dan taman. */
} as const;

/** Warna unit menurut urutan, lalu berulang: hijau tua, bata, ungu tua, tinta. Semuanya terbaca dengan teks putih. */
export const WARNA_UNIT: readonly string[] = ['#0F5257', '#A84A34', '#5B4B7A', '#152A2F'];

/** Warna avatar pembicara di percakapan: terbaca sebagai huruf putih di lingkaran dan sebagai nama di gelembung putih. */
export const WARNA_AVATAR: readonly string[] = ['#1F5E8C', '#8E3B62', '#175232', '#7E3424', '#7A5200', '#152A2F'];

/** Latar kotak potret tiap hewan (warna dari desain). */
export const WARNA_FOTO: Readonly<Record<string, string>> = {
  kucing: '#F1DCC6', kura: '#D3E3D4', beruang: '#D5E2EC', monyet: '#F6E3C2', kelinci: '#F0D6CD', katak: '#DCD7EA', panda: '#D6E6E6', pipit: '#F6E3C2', pinguin: '#D5E2EC',
};

/** Keluarga huruf. Plus Jakarta Sans ikut dibangun (main.tsx); yang lain huruf bawaan perangkat. */
export const HURUF = {
  /** Judul. */
  judul: '"Plus Jakarta Sans Variable", "Plus Jakarta Sans", "Avenir Next", system-ui, -apple-system, "Segoe UI", Roboto, sans-serif',
  /** Isi dan keterangan. */
  isi: '"Plus Jakarta Sans Variable", "Plus Jakarta Sans", "Avenir Next", system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
  /** Hanzi besar sebagai hiasan layar (berkait). */
  pajang: '"Noto Serif SC", "Songti SC", "Hiragino Mincho ProN", STSong, serif',
  /** Hanzi. */
  hanzi: '"PingFang SC", "Hiragino Sans GB", "Noto Sans SC", "Microsoft YaHei", "Source Han Sans SC", sans-serif',
  /** Kana dan kanji: huruf Jepang didahulukan supaya bentuk kanjinya bentuk Jepang. */
  jepang: '"Hiragino Sans", "Hiragino Kaku Gothic ProN", "Noto Sans JP", "Yu Gothic", Meiryo, sans-serif',
} as const;

/** Pasangan teks/latar yang dipakai di layar beserta batas kontras minimal (WCAG AA: 4,5 untuk teks biasa). */
export const PASANGAN_KONTRAS: ReadonlyArray<readonly [teks: string, latar: string, minimal: number]> = [
  [WARNA.teks, WARNA.latar, 4.5],
  [WARNA.teks, WARNA.kartu, 4.5],
  [WARNA.teksKedua, WARNA.latar, 4.5],
  [WARNA.teksKedua, WARNA.kartu, 4.5],
  [WARNA.pilihan, WARNA.kartu, 4.5],
  [WARNA.pilihan, WARNA.pilihanMuda, 4.5],
  [WARNA.pilihan, WARNA.latar, 4.5],
  [WARNA.benarTua, WARNA.benarMuda, 4.5],
  [WARNA.salahTua, WARNA.salahMuda, 4.5],
  [WARNA.teksNonaktif, WARNA.nonaktif, 4.5],
  [WARNA.teks, WARNA.aksi, 4.5],
  [WARNA.putih, WARNA.pilihan, 4.5],
  [WARNA.putih, WARNA.benar, 4.5],
  [WARNA.putih, WARNA.salah, 4.5],
  [WARNA.aksi, WARNA.teks, 4.5],
  ...WARNA_UNIT.map((w) => [WARNA.putih, w, 4.5] as const),
  ...WARNA_AVATAR.flatMap((w) => [[WARNA.putih, w, 4.5], [w, WARNA.kartu, 4.5], [w, WARNA.pilihanMuda, 4.5]] as const),
];

/** Mengubah "camelCase" menjadi "kebab-case" untuk nama variabel CSS. */
function namaVariabel(kunci: string): string {
  return '--' + kunci.replace(/[A-Z]/g, (h) => '-' + h.toLowerCase());
}

/** Memasang warna dan huruf sebagai variabel CSS di sebuah elemen (biasanya `<html>`). */
export function pasangTema(akar: HTMLElement = document.documentElement): void {
  for (const [k, v] of Object.entries(WARNA)) akar.style.setProperty(namaVariabel(k), v);
  for (const [k, v] of Object.entries(HURUF)) akar.style.setProperty(namaVariabel('huruf' + k[0]!.toUpperCase() + k.slice(1)), v);
}

/** Warna unit ke-`urutan` (dihitung dari awal materi; warna di berkas materi diabaikan seperti di iOS). */
export function warnaUnit(urutan: number): string {
  return WARNA_UNIT[urutan % WARNA_UNIT.length]!;
}

/** Warna avatar tetap untuk satu nama pembicara; tokoh utama (`saya`) selalu memakai warna pilihan. */
export function warnaAvatar(nama: string, saya: string): string {
  if (nama === saya) return WARNA.pilihan;
  const h = [...nama].reduce((jumlah, ch) => jumlah + ch.codePointAt(0)!, 0);
  return WARNA_AVATAR[h % WARNA_AVATAR.length]!;
}

/** Luminans relatif satu warna "#RRGGBB" menurut WCAG. */
function luminans(hex: string): number {
  const v = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * v[0]! + 0.7152 * v[1]! + 0.0722 * v[2]!;
}

/** Rasio kontras dua warna "#RRGGBB" (1 sampai 21). */
export function rasioKontras(a: string, b: string): number {
  const [terang, gelap] = [luminans(a), luminans(b)].sort((x, y) => y - x);
  return (terang! + 0.05) / (gelap! + 0.05);
}
