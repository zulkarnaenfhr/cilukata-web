// Akun online (Google, atau email dan kata sandi, di Supabase) yang dipakai layar. Yang nyata: `AkunService`.
// Dipisah supaya layar dan tes tidak bergantung pada jaringan.

/** Keadaan simpanan online. */
export type StatusSimpan =
  /** Belum tersambung ke akun. */
  | 'diam'
  | 'menyimpan'
  | 'tersimpan'
  /** Tidak ada internet atau server bermasalah; dicoba lagi nanti. */
  | 'tertunda'
  /** Akun sedang dipakai perangkat lain. */
  | 'pindah'
  /** Isi akun bukan dari versi web (mis. aplikasi iPhone), jadi tidak ditimpa. */
  | 'asing';

/** Sebab kegagalan akun; teksnya di kunci `akun.galat.*`. */
export type GalatAkun =
  | 'offline' | 'salah' | 'belumKonfirmasi' | 'lemah' | 'samaSandi' | 'kode' | 'terlaluSering'
  | 'email' | 'emailDitolak' | 'terdaftar' | 'tutup' | 'sesiHabis' | 'server'
  | 'googleMati' | 'googleGagal';

/** Kegagalan akun dengan sebabnya. */
export class AkunError extends Error {
  constructor(readonly jenis: GalatAkun) {
    super(jenis);
  }
}

/** Ringkasan kemajuan untuk memilih saat akun dan perangkat berbeda. */
export interface RingkasanKemajuan {
  xp: number;
  pelajaran: number;
}

/** Keadaan dan tindakan akun. */
export interface AkunPort {
  /** True bila aplikasi mewajibkan masuk. */
  readonly aktif: boolean;
  /** false bila server belum bisa mengirim email: daftar dan lupa sandi disembunyikan. Bawaan: bisa. */
  readonly emailSiap?: boolean;
  readonly masuk: boolean;
  readonly email: string;
  readonly status: StatusSimpan;
  /** True sesudah masuk, sampai kemajuan akun selesai diperiksa. */
  readonly memuat: boolean;
  /** Terisi bila pengguna harus memilih kemajuan akun atau perangkat. */
  readonly pilihan: { akun: RingkasanKemajuan; perangkat: RingkasanKemajuan } | null;
  /** Kegagalan saat kembali dari halaman Google; ditampilkan di layar masuk. */
  readonly galatAwal: GalatAkun | null;
  subscribe(listener: () => void): () => void;
  /** Membuka halaman masuk Google; kembali ke aplikasi ini dengan sebuah kode. */
  masukGoogle(): Promise<void>;
  daftar(email: string, sandi: string): Promise<'masuk' | 'kode'>;
  masukSandi(email: string, sandi: string): Promise<void>;
  kirimUlang(email: string): Promise<void>;
  konfirmasi(email: string, kode: string): Promise<void>;
  lupa(email: string): Promise<void>;
  gantiSandi(email: string, kode: string, sandi: string): Promise<void>;
  pilih(sumber: 'akun' | 'perangkat'): Promise<void>;
  /** Mengambil alih akun dari perangkat lain. */
  pakaiDiSini(): Promise<void>;
  /** false bila ada kemajuan yang belum tersimpan dan `paksa` tidak diberikan. */
  keluar(paksa?: boolean): Promise<boolean>;
  hapus(): Promise<void>;
  /** Membaca ulang sesi bila tab lain masuk atau keluar. */
  segarkan(): void;
}

/** Tanpa akun: tidak mewajibkan apa pun (bawaan, dan untuk tes). */
export const AKUN_KOSONG: AkunPort = {
  aktif: false,
  masuk: false,
  email: '',
  status: 'diam',
  memuat: false,
  pilihan: null,
  galatAwal: null,
  subscribe: () => () => {},
  masukGoogle: async () => {},
  daftar: async () => { throw new AkunError('server'); },
  masukSandi: async () => { throw new AkunError('server'); },
  kirimUlang: async () => {},
  konfirmasi: async () => {},
  lupa: async () => {},
  gantiSandi: async () => {},
  pilih: async () => {},
  pakaiDiSini: async () => {},
  keluar: async () => true,
  hapus: async () => {},
  segarkan() {},
};
