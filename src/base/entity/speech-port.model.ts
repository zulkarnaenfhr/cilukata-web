// Antarmuka suara dan efek yang dipakai layar. Layar hanya tahu antarmuka ini, jadi tes bisa memberi
// tiruan dan suara bawaan browser (`speech.ts`) bisa dipasang terpisah.

/** Efek suara pendek; namanya sama dengan nama berkas wav di `public/sounds/`. */
export type NamaEfek = 'correct' | 'wrong' | 'match' | 'complete';

/** Suara bawaan perangkat (membaca teks dengan keras). */
export interface SpeechPort {
  /** Browser punya mesin suara sama sekali. */
  readonly supported: boolean;
  /** Membaca teks; `pelan` untuk kecepatan lambat. Harus dipanggil dari ketukan pengguna (aturan iOS Safari). */
  speak(teks: string, opsi?: { pelan?: boolean; santai?: boolean; suara?: string; bahasa?: string; selesai?: () => void; perangkat?: boolean }): void;
  /** Membaca otomatis saat soal muncul (hanya bila diizinkan). */
  speakAuto(teks: string, bahasa?: string, selesai?: () => void): void;
  /** Membaca beberapa teks berurutan (percakapan). */
  speakSequence(daftar: readonly string[], bahasa?: string): void;
  /** Menghentikan bacaan yang sedang jalan. */
  stop(): void;
  /** False bila perangkat dipastikan tidak punya suara untuk bahasa itu (mis. "zh-CN"). Sebelum daftar suara siap dianggap ada. */
  hasVoice(bahasa: string): boolean;
  /** Menunggu daftar suara dimuat (paling lama sebentar), lalu selesai. */
  ready(): Promise<void>;
  /** Membuka kunci suara dari ketukan pengguna pertama (aturan browser). */
  unlock(): void;
}

/** Efek suara. */
export interface SoundPort {
  play(efek: NamaEfek): void;
}

/** Suara kosong: tidak mengeluarkan bunyi apa pun (bawaan sebelum suara nyata dipasang, dan untuk tes). */
export const SUARA_KOSONG: SpeechPort = {
  supported: true,
  speak() {},
  speakAuto() {},
  speakSequence() {},
  stop() {},
  hasVoice() { return true; },
  ready() { return Promise.resolve(); },
  unlock() {},
};

/** Hasil satu kali mendengarkan ucapan pelajar. */
export type HasilDengar =
  /** Ada ucapan; `heard[0]` transkripsi terbaik, sisanya alternatif. */
  | { status: 'ok'; heard: string[] }
  /** Tidak ada suara yang tertangkap. */
  | { status: 'tidakAda' }
  /** Izin mikrofon ditolak; pengenalan tidak bisa dipakai lagi di sesi ini. */
  | { status: 'ditolak' }
  /** Mesin gagal (mis. jaringan putus); boleh dicoba lagi. */
  | { status: 'galat' }
  /** Dibatalkan oleh layar (pindah soal). */
  | { status: 'batal' };

/** Satu sesi mendengarkan yang sedang berjalan. */
export interface SesiDengar {
  /** Berhenti mendengarkan dan minta hasilnya. */
  stop(): void;
  /** Membuang sesi tanpa hasil. */
  cancel(): void;
  /** Selesai saat mesin berhenti. Tidak pernah gagal; kegagalan jadi status. */
  hasil: Promise<HasilDengar>;
}

/** Pengenalan ucapan (mikrofon ke teks) bawaan browser. */
export interface RecognitionPort {
  /** Browser punya pengenalan ucapan. */
  readonly supported: boolean;
  /** Bisa dipakai sekarang: didukung dan izin belum ditolak. */
  readonly available: boolean;
  /**
   * Mulai mendengarkan dalam `bahasa` ("zh-CN"); `onSementara` menerima teks sementara, `onSiap` dipanggil
   * sekali saat mikrofon benar-benar sudah mendengar. Harus dari ketukan pengguna.
   */
  listen(bahasa: string, onSementara?: (teks: string) => void, onSiap?: () => void): SesiDengar;
}

/** Pengenalan kosong: tidak didukung (bawaan sebelum yang nyata dipasang, dan untuk tes). */
export const PENGENAL_KOSONG: RecognitionPort = {
  supported: false,
  available: false,
  listen() { return { stop() {}, cancel() {}, hasil: Promise.resolve({ status: 'galat' }) }; },
};

/** Efek kosong. */
export const EFEK_KOSONG: SoundPort = { play() {} };
