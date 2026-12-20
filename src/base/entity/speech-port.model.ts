// Antarmuka suara dan efek yang dipakai layar. Layar hanya tahu antarmuka ini, jadi tes bisa memberi
// tiruan dan suara bawaan browser (`speech.ts`) bisa dipasang terpisah.

/** Efek suara pendek; namanya sama dengan nama berkas wav di `public/sounds/`. */
export type NamaEfek = 'correct' | 'wrong' | 'match' | 'complete';

/** Suara bawaan perangkat (membaca teks dengan keras). */
export interface SpeechPort {
  /** Browser punya mesin suara sama sekali. */
  readonly supported: boolean;
  /** Membaca teks; `pelan` untuk kecepatan lambat. Harus dipanggil dari ketukan pengguna (aturan iOS Safari). */
  speak(teks: string, opsi?: { pelan?: boolean; bahasa?: string }): void;
  /** Membaca otomatis saat soal muncul (hanya bila diizinkan). */
  speakAuto(teks: string, bahasa?: string): void;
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

/** Efek kosong. */
export const EFEK_KOSONG: SoundPort = { play() {} };
