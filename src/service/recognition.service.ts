// Pengenalan ucapan bawaan browser (SpeechRecognition / webkitSpeechRecognition), sesuai `RecognitionPort`.
// Di Chrome dan Safari suara dikirim ke server pihak browser; karena itu Mode Anak tidak pernah memakainya
// (lihat `speech-policy.service.ts`). Bila izin mikrofon ditolak, pengenalan dianggap tidak tersedia
// selama sesi ini dan soal bicara dilewati tanpa merugikan skor.
import type { HasilDengar, RecognitionPort, SesiDengar } from '@base/entity/speech-port.model';

/** Satu alternatif transkripsi. */
interface Alternatif { transcript: string }
/** Satu hasil (potongan ucapan) berisi beberapa alternatif. */
type HasilPotong = ArrayLike<Alternatif>;
/** Peristiwa `result` dari mesin. */
export interface PeristiwaHasil { results: ArrayLike<HasilPotong> }
/** Peristiwa `error` dari mesin. */
export interface PeristiwaGalat { error: string }

/** Bagian mesin pengenal yang dipakai (subset `SpeechRecognition`). */
export interface MesinPengenal {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((e: PeristiwaHasil) => void) | null;
  onerror: ((e: PeristiwaGalat) => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
  abort(): void;
}

/** Pembuat mesin pengenal baru. */
export type PembuatMesin = () => MesinPengenal;

/** Mencari konstruktor pengenal ucapan di jendela; null bila browser tidak punya. */
export function pembuatMesinBrowser(win: Window = window): PembuatMesin | null {
  const w = win as unknown as { SpeechRecognition?: new () => MesinPengenal; webkitSpeechRecognition?: new () => MesinPengenal };
  const Ctor = w.SpeechRecognition ?? w.webkitSpeechRecognition;
  return Ctor ? () => new Ctor() : null;
}

/** Galat yang berarti mikrofon tidak bisa dipakai sama sekali (izin ditolak atau tidak ada mikrofon). */
const GALAT_IZIN = new Set(['not-allowed', 'service-not-allowed', 'audio-capture']);

/** Teks terbaik dan alternatifnya dari daftar hasil mesin, tanpa yang kosong atau kembar. */
export function kumpulkanUcapan(hasil: ArrayLike<HasilPotong>): string[] {
  const potong = Array.from(hasil);
  const terbaik = potong.map((p) => p[0]?.transcript ?? '').join('').trim();
  // Alternatif hanya berarti bila ucapan satu potong; potongan ganda sudah disambung di `terbaik`.
  const alternatif = potong.length === 1 ? Array.from(potong[0]!).map((a) => a.transcript.trim()) : [];
  return [...new Set([terbaik, ...alternatif].filter((t) => t !== ''))];
}

/** Pengenalan ucapan browser. */
export class RecognitionService implements RecognitionPort {
  /** Izin mikrofon pernah ditolak di sesi ini. */
  private ditolak = false;

  constructor(private readonly buat: PembuatMesin | null = pembuatMesinBrowser()) {}

  get supported(): boolean { return this.buat !== null; }
  get available(): boolean { return this.supported && !this.ditolak; }

  listen(bahasa: string, onSementara?: (teks: string) => void): SesiDengar {
    if (!this.buat || this.ditolak) {
      return { stop() {}, cancel() {}, hasil: Promise.resolve({ status: this.ditolak ? 'ditolak' : 'galat' } as HasilDengar) };
    }
    let mesin: MesinPengenal;
    try { mesin = this.buat(); } catch { return { stop() {}, cancel() {}, hasil: Promise.resolve({ status: 'galat' }) }; }
    mesin.lang = bahasa;
    mesin.continuous = false;
    mesin.interimResults = true;
    mesin.maxAlternatives = 5;
    let didengar: string[] = [];
    let galat: HasilDengar | null = null;
    let selesai!: (h: HasilDengar) => void;
    const hasil = new Promise<HasilDengar>((r) => { selesai = r; });
    mesin.onresult = (e) => {
      didengar = kumpulkanUcapan(e.results);
      if (didengar[0]) onSementara?.(didengar[0]);
    };
    mesin.onerror = (e) => {
      if (GALAT_IZIN.has(e.error)) { this.ditolak = true; galat = { status: 'ditolak' }; }
      else if (e.error === 'no-speech') galat = { status: 'tidakAda' };
      else if (e.error === 'aborted') galat = { status: 'batal' };
      else galat = { status: 'galat' };
    };
    mesin.onend = () => {
      if (galat && galat.status !== 'tidakAda') selesai(galat);
      else if (didengar.length > 0) selesai({ status: 'ok', heard: didengar });
      else selesai(galat ?? { status: 'tidakAda' });
    };
    try { mesin.start(); } catch { selesai({ status: 'galat' }); }
    return {
      stop: () => { try { mesin.stop(); } catch { /* sudah berhenti */ } },
      cancel: () => {
        mesin.onresult = null;
        mesin.onerror = null;
        mesin.onend = null;
        try { mesin.abort(); } catch { /* sudah berhenti */ }
        selesai({ status: 'batal' });
      },
      hasil,
    };
  }
}
