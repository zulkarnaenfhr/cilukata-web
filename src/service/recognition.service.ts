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

/** Lama menunggu ucapan pertama sebelum mesin dihentikan (md). */
export const TUNGGU_BICARA = 10000;
/** Diam selama ini sesudah ucapan terakhir berarti pelajar sudah selesai bicara (md). Pelajar sering berpikir di tengah kalimat. */
export const JEDA_DIAM = 3000;
/** Paling banyak mesin dinyalakan lagi dalam satu giliran, kalau ia berhenti duluan. */
const MAKS_LANJUT = 8;
/** Lama menunggu `onend` sesudah mesin diminta berhenti (md). */
export const TUNGGU_SELESAI = 2000;
/** Sesudah `onstart`, selama ini menunggu `onaudiostart` sebelum mesin dianggap siap juga (md). */
export const CADANGAN_SIAP = 1000;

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

/** Satuan pembanding potongan: tiap aksara Han atau kana, dan tiap kata Latin. Tanda baca diabaikan. */
const SATUAN_UCAPAN = /[\p{sc=Han}\p{sc=Hira}\p{sc=Kana}ー々]|(?:(?![\p{sc=Han}\p{sc=Hira}\p{sc=Kana}ー々])[\p{L}\p{N}'’])+/gu;
const satuan = (teks: string): string[] => teks.toLowerCase().match(SATUAN_UCAPAN) ?? [];

/** True bila `baru` adalah `lama` yang diteruskan. Kata terakhir `lama` boleh belum utuh bila didahului kata lain. */
function lanjutanDari(baru: string[], lama: string[]): boolean {
  return lama.length > 0 && lama.every((s, i) => baru[i] === s || (i > 0 && i === lama.length - 1 && !!baru[i]?.startsWith(s)));
}

/** Kata bilangan dan aksara angka boleh berulang (nomor telepon), begitu juga tawa. */
const BOLEH_ULANG = /^(?:[零〇一二两三四五六七八九十百千万亿幺哈\d\s]+|(?:zero|oh|one|two|three|four|five|six|seven|eight|nine)(?:\s+(?:zero|oh|one|two|three|four|five|six|seven|eight|nine))*)$/i;
/** Pemisah yang kadang disisipkan pengenal di antara ulangan. */
const SELA = '[\\s，、。,.!?！？]*';
/** Satu aksara tiga kali beruntun atau lebih; dua dibiarkan (谢谢, 爸爸, 天天). */
const AKSARA_ULANG = /([\p{sc=Han}\p{sc=Hira}\p{sc=Kana}])\1{2,}/gu;
/** Kata dua aksara atau lebih yang diulang tiga kali atau lebih. */
const KATA_CJK_ULANG = new RegExp(`([\\p{sc=Han}\\p{sc=Hira}\\p{sc=Kana}ー]{2,8}?)(?:${SELA}\\1){2,}`, 'gu');
/** Satu sampai empat kata Latin yang diulang tiga kali atau lebih. */
const KATA_LATIN_ULANG = /(?<![\p{L}\p{N}'])([\p{sc=Latin}']{2,}|I)((?:\s+[\p{sc=Latin}']+){0,3}?)(?:[\s,.!?]+\1\2(?![\p{L}\p{N}'])){2,}/giu;

/** Membuang gagap pengenal suara: ulangan yang sama tiga kali beruntun atau lebih. */
function buangUlang(teks: string): string {
  return teks
    .replace(AKSARA_ULANG, (semua, a: string) => (BOLEH_ULANG.test(a) ? semua : a + a))
    // Kata ulang kana (いろいろ) memang dua kali.
    .replace(KATA_CJK_ULANG, (semua, k: string) => (BOLEH_ULANG.test(k) ? semua : /^[\p{sc=Hira}\p{sc=Kana}ー]+$/u.test(k) ? k + k : k))
    .replace(KATA_LATIN_ULANG, (semua, a: string, b: string) => (BOLEH_ULANG.test(a + b) ? semua : a + b));
}

/** Teks terbaik dan alternatifnya dari daftar hasil mesin, tanpa yang kosong atau kembar. */
export function kumpulkanUcapan(hasil: ArrayLike<HasilPotong>): string[] {
  // Sebagian perangkat (iPhone) mengirim potongan yang isinya terus memanjang: potongan lama diganti, bukan disambung.
  let dipakai: HasilPotong[] = [];
  const teks = (p: HasilPotong): string => p[0]?.transcript ?? '';
  for (const p of Array.from(hasil)) {
    const baru = satuan(teks(p));
    const i = dipakai.findIndex((_, j) => lanjutanDari(baru, satuan(dipakai.slice(j).map(teks).join(''))));
    if (i >= 0) dipakai = dipakai.slice(0, i);
    dipakai.push(p);
  }
  const rapi = (t: string): string => buangUlang(t.trim());
  const terbaik = rapi(dipakai.map(teks).join(''));
  // Alternatif hanya berarti bila ucapan satu potong; potongan ganda sudah disambung di `terbaik`.
  const alternatif = dipakai.length === 1 ? Array.from(dipakai[0]!).map((a) => rapi(a.transcript)) : [];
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

  listen(bahasa: string, onSementara?: (teks: string) => void, onSiap?: () => void): SesiDengar {
    if (!this.buat || this.ditolak) {
      return { stop() {}, cancel() {}, hasil: Promise.resolve({ status: this.ditolak ? 'ditolak' : 'galat' } as HasilDengar) };
    }
    this.buang?.();
    let mesin: MesinPengenal;
    try { mesin = this.buat(); } catch { return { stop() {}, cancel() {}, hasil: Promise.resolve({ status: 'galat' }) }; }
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
    let siap = false;
    let cadanganSiap: ReturnType<typeof setTimeout> | undefined;
    /** Ucapan dari mesin sebelumnya, bila sudah dinyalakan lagi. */
    let sebelumnya: HasilPotong[] = [];
    let lanjutanKe = 0;
    /** Mikrofon sudah benar-benar mendengar; layar diberi tahu sekali. */
    const tandaiSiap = (): void => {
      if (siap) return;
      siap = true;
      clearTimeout(cadanganSiap);
      onSiap?.();
    };
    const jadwalkan = (md: number, fn: () => void): void => {
      clearTimeout(jaga);
      jaga = setTimeout(fn, md);
    };
    const copot = (): void => {
      mesin.onstart = null;
      mesin.onaudiostart = null;
      mesin.onresult = null;
      mesin.onerror = null;
      mesin.onend = null;
    };
    const lepas = (): void => {
      tamat = true;
      this.buang = null;
      clearTimeout(jaga);
      clearTimeout(batas);
      clearTimeout(cadanganSiap);
      copot();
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

    const hasilMasuk = (e: PeristiwaHasil): void => {
      const sebelum = didengar[0];
      const baru = kumpulkanUcapan([...sebelumnya, ...Array.from(e.results)]);
      const utama = baru[0];
      // Safari kadang mengirim hasil kosong di akhir: ucapan yang sudah terdengar tidak boleh terhapus.
      if (!utama) return;
      didengar = baru;
      tandaiSiap();
      if (!sebelum) this.catat('ada ucapan');
      // Safari bisa mengirim teks yang sama berulang kali; hanya teks yang berubah yang berarti masih bicara.
      if (!berhenti && utama !== sebelum) jadwalkan(JEDA_DIAM, hentikan);
      onSementara?.(utama);
    };
    const galatMasuk = (e: PeristiwaGalat): void => {
      this.catat(`galat ${e.error}`);
      // Hanya izin yang ditolak yang permanen. `audio-capture` dan `service-not-allowed` bisa pulih, jadi boleh dicoba lagi.
      // Penolakan saat dinyalakan lagi bukan soal izin (izinnya baru saja dipakai).
      if (e.error === 'not-allowed' && lanjutanKe === 0) { this.ditolak = true; galat = { status: 'ditolak' }; }
      else if (e.error === 'no-speech') galat = { status: 'tidakAda' };
      else if (e.error === 'aborted') galat = { status: 'batal' };
      else galat = { status: 'galat' };
    };
    const pasang = (): void => {
      mesin.lang = bahasa;
      // Jangan berhenti di jeda pertama: kapan selesai ditentukan `JEDA_DIAM` atau ketukan pelajar.
      mesin.continuous = true;
      mesin.interimResults = true;
      mesin.maxAlternatives = 5;
      mesin.onresult = hasilMasuk;
      mesin.onerror = galatMasuk;
      mesin.onstart = () => {
        this.catat('pengenal menyala');
        if (!siap) cadanganSiap = setTimeout(tandaiSiap, CADANGAN_SIAP);
      };
      mesin.onaudiostart = () => {
        this.catat('suara masuk');
        tandaiSiap();
      };
      mesin.onend = mesinBerhenti;
    };
    /** Sebagian browser tetap berhenti sendiri saat pelajar jeda: nyalakan mesin baru dan teruskan ucapannya. */
    const lanjutkan = (): boolean => {
      lanjutanKe++;
      this.catat('dilanjutkan');
      copot();
      try { mesin.abort(); } catch { /* sudah berhenti */ }
      // Bahasa Inggris memisahkan kata dengan spasi; Mandarin dan Jepang tidak.
      sebelumnya = [[{ transcript: `${didengar[0]}${/^(zh|ja)/.test(bahasa) ? '' : ' '}` }]];
      galat = null;
      try {
        mesin = this.buat!();
        pasang();
        mesin.start();
        return true;
      } catch { return false; }
    };
    const mesinBerhenti = (): void => {
      const belumSelesai = !berhenti && didengar.length > 0 && (!galat || galat.status === 'tidakAda');
      if (belumSelesai && lanjutanKe < MAKS_LANJUT && lanjutkan()) return;
      tutup();
    };
    pasang();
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
    this.catat(`mulai ${bahasa}`);
    // Suara tokoh yang masih jalan (atau macet di iPhone) dipotong; `cancel` hanya bila memang sedang bicara.
    if (typeof speechSynthesis !== 'undefined' && (speechSynthesis.speaking || speechSynthesis.pending)) {
      speechSynthesis.cancel();
      this.catat('suara tokoh dipotong');
    }
    try { mesin.start(); } catch (e) {
      this.catat(`gagal mulai ${e instanceof Error ? e.name : ''}`);
      lepas();
      selesai({ status: 'galat' });
    }
    return { stop: hentikan, cancel: batalkan, hasil };
  }
}
