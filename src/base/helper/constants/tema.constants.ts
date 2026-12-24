// Tema aplikasi dari SATU berkas: semua warna dan huruf ada di sini, lalu dipasang sebagai variabel CSS.
// Berkas `app.css` hanya boleh memakai `var(--nama)`; tes memastikan tidak ada kode warna di sana.
// Nilainya sama dengan `Theme.swift` di aplikasi iOS supaya nuansanya sama.

/** Warna menurut peran (kode heksa). */
export const WARNA = {
  latar: '#FFF9F0',
  kartu: '#FFFFFF',
  teks: '#2A1E5C',
  teksKedua: '#62597F',
  /** Tautan, pilihan, dan tab aktif. */
  pilihan: '#6B3FE0',
  pilihanMuda: '#EEE8FF',
  /** Aksi dan hadiah. Jangan dipakai untuk teks atau ikon di latar terang. */
  aksi: '#FFB81C',
  benar: '#0B7A6E',
  benarTua: '#075E55',
  benarMuda: '#D9F5EF',
  salah: '#C43A2B',
  /** Teks di atas `salahMuda` (`salah` kurang kontras di sana). */
  salahTua: '#962519',
  salahMuda: '#FFE3DD',
  garis: '#8C82AB',
  nonaktif: '#E9E4F2',
  teksNonaktif: '#6A6385',
  /** Hiasan saja, bukan untuk teks. */
  headphone: '#FF8A1F',
  putih: '#FFFFFF',
  /** Sisi bawah batu pijakan di peta (hiasan). */
  aksiTua: '#C98A00',
  pilihanTua: '#4A26AD',
  /** Hutan bambu di peta (hiasan, bukan untuk teks). */
  hutanLangit: '#EAF6FF',
  hutanRumput: '#D3EFCB',
  hutanBambu: '#8FCB8A',
  hutanRuas: '#5FA862',
  hutanJalan: '#E9C98F',
  /** Gambar tokoh Video Call (hiasan). */
  mata: '#2B2B2B',
  mulut: '#7A2E2E',
  lidah: '#FF8A8A',
  pipi: '#FF9EB5',
  bulu: '#2F2F35',
  /** Latar di belakang tokoh Video Call (hiasan): kamar asrama, kafe, kelas, hutan bambu, dan taman. */
  adeganAsrama: '#FCE3BD',
  adeganKafe: '#F2CDB4',
  adeganKelas: '#DCEFE2',
  adeganLangit: '#BFE6FF',
  adeganKabut: '#E2F4DA',
  adeganLantai: '#C99A6B',
  adeganKayu: '#A9744F',
  adeganKayuTua: '#7A4F33',
  adeganKain: '#6FA8DC',
  adeganMerah: '#E8747C',
  adeganPapan: '#2F6B57',
  adeganKapur: '#E8F4EC',
  adeganLampu: '#FFE08A',
  adeganDaun: '#8CCB6E',
  adeganDaunTua: '#4C9A58',
  adeganBunga: '#F7B6CE',
  /** Layar gelap Nonton (cerita anime). */
  nontonMalam: '#1B1530',
  nontonPanel: '#2A2145',
  nontonPilih: '#3D3166',
  nontonRedup: '#C7BFE6',
  nontonBenar: '#4ADE80',
  nontonBenarTua: '#14532D',
  nontonSalah: '#F87171',
} as const;

/** Warna unit menurut urutan, lalu berulang: ungu, biru, magenta, nila. Semuanya terbaca dengan teks putih. */
export const WARNA_UNIT: readonly string[] = ['#6B3FE0', '#2563C9', '#B82C7C', '#2A1E5C'];

/** Warna avatar pembicara di percakapan: terbaca sebagai huruf putih di lingkaran dan sebagai nama di gelembung putih. */
export const WARNA_AVATAR: readonly string[] = ['#2563C9', '#B82C7C', '#075E55', '#962519', '#8A5200', '#2A1E5C'];

/** Keluarga huruf (huruf bawaan perangkat, tanpa unduhan). */
export const HURUF = {
  /** Judul: tebal dan membulat. */
  judul: 'ui-rounded, "SF Pro Rounded", "Nunito", system-ui, -apple-system, "Segoe UI", Roboto, sans-serif',
  /** Isi dan keterangan. */
  isi: 'system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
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
