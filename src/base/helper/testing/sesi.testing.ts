// Pembantu tes layar: sesi dengan penyimpanan memori, materi nyata tanpa jaringan, suara palsu, dan acak tetap.
import { act } from '@testing-library/react';
import { Session, type SessionDeps } from '@service/session.service';
import { MemoryStorage } from '@base/security/storage.service';
import { storageKey } from '@base/security/versioned-store.service';
import type { PwaPort, StatusPwa } from '@base/entity/pwa-port.model';
import type { HasilDengar, NamaEfek, RecognitionPort, SesiDengar, SoundPort, SpeechPort } from '@base/entity/speech-port.model';
import { kamusNyata } from './kamus.testing';
import { berkasMateri, materiNyata, pinyinNyataMentah } from './materi.testing';
import { ceritaNyata, jepangNyata, panggilanDasarNyata } from './panggilan.testing';
// Tabel judul Jepang dimuat lebih dulu: impor dinamis di pemuat materi lalu selesai tanpa menunggu berkas, sehingga
// helper tes yang hanya menunggu microtask tetap melihat halaman yang sudah jadi.
import '@base/helper/message/label-en-jepang.message';

/** Pengacak tetap (LCG) supaya urutan opsi di tes selalu sama. */
export function acakTetap(benih = 7): () => number {
  let s = benih;
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
}

/** Suara palsu: mencatat apa yang diminta dibaca. */
export class SuaraPalsu implements SpeechPort {
  /** Catatan: "speak:teks", "pelan:teks", "auto:teks", "urut:a|b", "stop". */
  catatan: string[] = [];
  supported = true;
  /** Bahasa yang dianggap punya suara. */
  suara = new Set<string>(['zh-CN', 'en-US']);
  /** Pemberitahuan "selesai bicara" dari ucapan terakhir; tes memanggilnya lewat `selesaiBicara`. */
  private selesai: (() => void) | null = null;
  /** Ucapan terakhir diminta santai (Video Call). */
  santai: boolean | undefined;
  /** Ucapan terakhir diminta memakai suara perangkat. */
  perangkat: boolean | undefined;
  /** Suara rekaman tokoh pada ucapan terakhir. */
  suaraTokoh: string | undefined;
  /** Bahasa ucapan terakhir yang diminta (kosong bila tidak diberikan). */
  bahasaTerakhir: string | undefined;
  speak(teks: string, opsi?: { pelan?: boolean; santai?: boolean; suara?: string; selesai?: () => void; bahasa?: string; perangkat?: boolean }): void {
    this.perangkat = opsi?.perangkat;
    this.catatan.push(`${opsi?.pelan ? 'pelan' : 'speak'}:${teks}`);
    this.bahasaTerakhir = opsi?.bahasa;
    this.santai = opsi?.santai;
    this.suaraTokoh = opsi?.suara;
    this.selesai = opsi?.selesai ?? null;
  }
  /** Menirukan mesin suara yang selesai membaca ucapan terakhir. */
  selesaiBicara(): void { const f = this.selesai; this.selesai = null; f?.(); }
  speakAuto(teks: string, _bahasa?: string, selesai?: () => void): void { this.catatan.push(`auto:${teks}`); this.selesai = selesai ?? null; }
  speakSequence(daftar: readonly string[]): void { this.catatan.push(`urut:${daftar.join('|')}`); }
  stop(): void { this.catatan.push('stop'); }
  hasVoice(bahasa: string): boolean { return this.suara.has(bahasa); }
  ready(): Promise<void> { return Promise.resolve(); }
  unlock(): void { this.catatan.push('unlock'); }
}

/** Efek palsu: mencatat nama efek yang diputar. */
export class EfekPalsu implements SoundPort {
  diputar: NamaEfek[] = [];
  play(efek: NamaEfek): void { this.diputar.push(efek); }
}

/** Pengenal ucapan palsu: tes menentukan kapan dan apa hasilnya lewat `selesaikan`. */
export class PengenalPalsu implements RecognitionPort {
  supported = true;
  available = true;
  /** Bahasa tiap kali mulai mendengarkan. */
  mulai: string[] = [];
  /** Berapa kali `stop` dan `cancel` dipanggil. */
  berhenti = 0;
  dibatalkan = 0;
  private selesai: ((h: HasilDengar) => void) | null = null;
  private sementara: ((t: string) => void) | undefined;
  listen(bahasa: string, onSementara?: (teks: string) => void): SesiDengar {
    this.mulai.push(bahasa);
    this.sementara = onSementara;
    const hasil = new Promise<HasilDengar>((r) => { this.selesai = r; });
    return { stop: () => { this.berhenti++; }, cancel: () => { this.dibatalkan++; }, hasil };
  }
  /** Mengirim teks sementara ke layar. */
  teksSementara(teks: string): void { this.sementara?.(teks); }
  /** Menyelesaikan sesi mendengarkan yang sedang berjalan. */
  selesaikan(hasil: HasilDengar): void { if (hasil.status === 'ditolak') this.available = false; this.selesai?.(hasil); }
}

/** PWA palsu: tes mengganti status dengan `atur` dan memeriksa berapa kali "Perbarui sekarang" ditekan. */
export class PwaPalsu implements PwaPort {
  status: StatusPwa = 'tidak-aktif';
  diperbarui = 0;
  private readonly pendengar = new Set<() => void>();
  subscribe(f: () => void): () => void { this.pendengar.add(f); return () => this.pendengar.delete(f); }
  perbarui(): void { this.diperbarui++; }
  /** Mengganti status di dalam `act` supaya layar yang berlangganan digambar ulang. */
  atur(status: StatusPwa): void { act(() => { this.status = status; for (const f of [...this.pendengar]) f(); }); }
}

/** Isi berkas data nyata untuk satu alamat (selain potongan kamus). */
export function berkasUji(url: string): unknown {
  if (url.includes('pinyin')) return pinyinNyataMentah();
  if (url.includes('panggilan_ja')) return jepangNyata();
  if (url.includes('panggilan')) return panggilanDasarNyata();
  if (url.includes('cerita_vc')) return ceritaNyata();
  if (url.includes('kamus_ja')) return berkasMateri('kamus_ja.json');
  if (url.includes('goresan_ja')) return berkasMateri('goresan_ja.json');
  // Berkas Jepang diberikan apa adanya (per tingkat); pemuat yang menggabungkannya.
  const jepang = /course_ja\w*\.json/.exec(url)?.[0];
  if (jepang) return berkasMateri(jepang);
  return materiNyata(url.includes('course_en') ? 'english' : 'mandarin');
}

/**
 * Sesi uji: materi dan kamus nyata dari public/data (zh dan en), penyimpanan baru, suara dan efek palsu.
 * Mode Anak dianggap sudah dipilih (kalau tidak, aplikasi hanya menampilkan layar pilih mode);
 * `pengunjungBaru` membiarkannya belum dipilih. Bahasa tampilannya Indonesia; `bahasaBawaan` membiarkannya seperti
 * pengunjung yang belum pernah memilih.
 */
export function sesiUji({ pengunjungBaru, bahasaBawaan, ...deps }: SessionDeps & { pengunjungBaru?: boolean; bahasaBawaan?: boolean } = {}): Session & { suara: SuaraPalsu; efek: EfekPalsu } {
  const suara = new SuaraPalsu();
  const efek = new EfekPalsu();
  const storage = deps.storage ?? new MemoryStorage();
  const kunci = storageKey('tampilan');
  if (!bahasaBawaan && storage.getItem(kunci) === null) storage.setItem(kunci, JSON.stringify({ v: 1, data: { bahasa: 'id' } }));
  const sesi = new Session({
    fetcher: (url) => (url.includes('/kamus/') ? kamusNyata(url) : Promise.resolve(berkasUji(url))),
    speech: suara,
    sound: efek,
    random: acakTetap(),
    ...deps,
    storage,
  });
  if (!pengunjungBaru && !sesi.modes.hasChosen) sesi.modes.chooseKids();
  return Object.assign(sesi, { suara, efek });
}

/** Menunggu `ms` milidetik (waktu nyata) di dalam `act`, supaya gambar ulang React yang terjadi selama itu ikut selesai. */
export async function tunggu(ms = 0): Promise<void> {
  await act(async () => { await new Promise((r) => setTimeout(r, ms)); });
}
