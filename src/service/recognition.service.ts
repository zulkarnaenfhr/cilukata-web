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
  onstart?: (() => void) | null;
  onaudiostart?: (() => void) | null;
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

/** Lama menunggu ucapan pertama sebelum mesin dihentikan (md). */
export const TUNGGU_BICARA = 10000;
/** Diam selama ini sesudah ucapan terakhir berarti pelajar sudah selesai bicara (md). */
export const JEDA_DIAM = 2000;
/** Lama menunggu `onend` sesudah mesin diminta berhenti (md). */
export const TUNGGU_SELESAI = 2000;

/** Paling lama satu kali merekam (md), walaupun teksnya terus bertambah. Sesudah itu yang sudah terdengar dikirim. */
export const MAKS_REKAM = 20000;

/** Kunci catatan kejadian mikrofon di perangkat (dibaca `public/cek-mikrofon.html`). */
export const KUNCI_CATATAN = 'cilukata.catatan-mik';
const MAKS_CATATAN = 60;

/** Menyimpan satu baris kejadian di perangkat saja. Isi ucapan tidak pernah dicatat. */
function catatDiPerangkat(baris: string): void {
  try {
    const lama = JSON.parse(window.localStorage.getItem(KUNCI_CATATAN) ?? '[]') as string[];
    const jam = new Date().toTimeString().slice(0, 8);
    window.localStorage.setItem(KUNCI_CATATAN, JSON.stringify([...lama, `${jam} ${baris}`].slice(-MAKS_CATATAN)));
  } catch { /* penyimpanan penuh atau dimatikan: catatan tidak penting */ }
}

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

  /** Membuang sesi yang sedang jalan; Safari macet bila dua pengenal hidup bersamaan. */
  private buang: (() => void) | null = null;

  constructor(
    private readonly buat: PembuatMesin | null = pembuatMesinBrowser(),
    private readonly catat: (baris: string) => void = catatDiPerangkat,
  ) {}

  get supported(): boolean { return this.buat !== null; }
  get available(): boolean { return this.supported && !this.ditolak; }

  listen(bahasa: string, onSementara?: (teks: string) => void): SesiDengar {
    if (!this.buat || this.ditolak) {
      return { stop() {}, cancel() {}, hasil: Promise.resolve({ status: this.ditolak ? 'ditolak' : 'galat' } as HasilDengar) };
    }
    this.buang?.();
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

    // Safari (terutama di iPhone) kadang tidak pernah berhenti sendiri dan tidak mengirim `onend`.
    // Tanpa penjaga waktu di bawah, layar terus "mendengarkan" dan pelajar tidak mendapat jawaban.
    let jaga: ReturnType<typeof setTimeout> | undefined;
    /** Batas total, tidak ikut diulang oleh hasil baru. */
    let batas: ReturnType<typeof setTimeout> | undefined;
    let tamat = false;
    const jadwalkan = (md: number, fn: () => void): void => {
      clearTimeout(jaga);
      jaga = setTimeout(fn, md);
    };
    const lepas = (): void => {
      tamat = true;
      this.buang = null;
      clearTimeout(jaga);
      clearTimeout(batas);
      mesin.onresult = null;
      mesin.onerror = null;
      mesin.onend = null;
    };
    /** Menutup sesi dengan apa yang sudah didapat. Ucapan yang terlanjur terdengar tidak dibuang. */
    const tutup = (): void => {
      if (tamat) return;
      lepas();
      let akhir: HasilDengar;
      if (galat?.status === 'ditolak') akhir = galat;
      else if (didengar.length > 0) akhir = { status: 'ok', heard: didengar };
      // "batal" dari mesin sendiri (bukan dari `cancel`) tetap harus memberi pesan ke pelajar.
      else akhir = galat && galat.status !== 'batal' ? galat : { status: 'tidakAda' };
      this.catat(`selesai ${akhir.status}`);
      // Safari bisa tetap memegang mikrofon sesudah selesai, lalu giliran berikutnya tidak mendengar apa pun.
      try { mesin.abort(); } catch { /* sudah berhenti */ }
      selesai(akhir);
    };
    /** Sudah diminta berhenti: hasil susulan tidak boleh menggeser jadwal penutupan. */
    let berhenti = false;
    const hentikan = (): void => {
      if (tamat || berhenti) return;
      berhenti = true;
      this.catat('diminta berhenti');
      jadwalkan(TUNGGU_SELESAI, () => {
        this.catat('mesin tidak menjawab');
        tutup();
      });
      try { mesin.stop(); } catch { /* sudah berhenti */ }
    };

    mesin.onresult = (e) => {
      const sebelum = didengar[0];
      const baru = kumpulkanUcapan(e.results);
      // Safari kadang mengirim hasil kosong di akhir: ucapan yang sudah terdengar tidak boleh terhapus.
      if (!baru[0]) return;
      didengar = baru;
      if (!sebelum) this.catat('ada ucapan');
      // Safari bisa mengirim teks yang sama berulang kali; hanya teks yang berubah yang berarti masih bicara.
      if (!berhenti && didengar[0] !== sebelum) jadwalkan(JEDA_DIAM, hentikan);
      onSementara?.(didengar[0]);
    };
    mesin.onerror = (e) => {
      this.catat(`galat ${e.error}`);
      if (GALAT_IZIN.has(e.error)) { this.ditolak = true; galat = { status: 'ditolak' }; }
      else if (e.error === 'no-speech') galat = { status: 'tidakAda' };
      else if (e.error === 'aborted') galat = { status: 'batal' };
      else galat = { status: 'galat' };
    };
    mesin.onstart = () => this.catat('pengenal menyala');
    mesin.onaudiostart = () => this.catat('suara masuk');
    mesin.onend = tutup;
    const batalkan = (): void => {
      if (tamat) return;
      lepas();
      this.catat('dibatalkan');
      try { mesin.abort(); } catch { /* sudah berhenti */ }
      selesai({ status: 'batal' });
    };
    this.buang = batalkan;
    jadwalkan(TUNGGU_BICARA, hentikan);
    batas = setTimeout(hentikan, MAKS_REKAM);
    const suaraMasihJalan = typeof speechSynthesis !== 'undefined' && (speechSynthesis.speaking || speechSynthesis.pending);
    this.catat(`mulai ${bahasa}${suaraMasihJalan ? ' (suara tokoh masih jalan)' : ''}`);
    try { mesin.start(); } catch (e) {
      this.catat(`gagal mulai ${e instanceof Error ? e.name : ''}`);
      lepas();
      selesai({ status: 'galat' });
    }
    return { stop: hentikan, cancel: batalkan, hasil };
  }
}
