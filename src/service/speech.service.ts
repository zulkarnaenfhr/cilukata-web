// Suara bawaan perangkat lewat `speechSynthesis` (zh-CN dan en-US), tanpa unduhan dan tanpa server.
// Aturan browser yang ditangani di sini:
//  - Daftar suara dimuat belakangan: ditunggu lewat `voiceschanged` (paling lama `batasMs`).
//  - iOS Safari hanya mengizinkan suara yang dimulai dari ketukan pengguna: `unlock()` dipanggil pada
//    ketukan pertama dan membunyikan ucapan senyap sekali, sesudah itu pembacaan otomatis diizinkan.
//  - Suara Mandarin Hong Kong (Kanton) tidak dipakai untuk Mandarin.
//  - Kana selalu dibaca suara Jepang; kanji saja mengikuti bahasa yang dipelajari (Jepang atau Mandarin).
import type { SpeechPort } from '@base/entity/speech-port.model';
import { teksSuaraPerKalimat } from '@base/helper/util/kalimat.util';
import { adaHanzi, adaKana } from '@base/helper/util/teks.util';
import { cariRekaman } from './rekaman.service';

/** Satu suara (subset `SpeechSynthesisVoice`). */
export interface SuaraBrowser {
  name: string;
  lang: string;
  localService?: boolean;
  default?: boolean;
  voiceURI?: string;
}

/** Satu ucapan (subset `SpeechSynthesisUtterance` yang kita isi). */
export interface UcapanBrowser {
  text: string;
  lang: string;
  rate: number;
  pitch: number;
  volume: number;
  voice: SuaraBrowser | null;
  onend?: (() => void) | null;
  onerror?: (() => void) | null;
}

/** Mesin suara browser (subset `SpeechSynthesis`). */
export interface MesinSuara {
  getVoices(): SuaraBrowser[];
  speak(u: UcapanBrowser): void;
  cancel(): void;
  speaking?: boolean;
  pending?: boolean;
  addEventListener(jenis: 'voiceschanged', fn: () => void): void;
  removeEventListener?(jenis: 'voiceschanged', fn: () => void): void;
}

/** Pemutar berkas rekaman (subset `HTMLAudioElement`). */
export interface PemutarSuara {
  src: string;
  playbackRate: number;
  onended: (() => void) | null;
  onerror: (() => void) | null;
  play(): Promise<void> | void;
  pause(): void;
}

/** Pilihan membuat layanan suara. */
export interface PilihanSuara {
  /** Mesin suara; null bila browser tidak mendukung. Bawaan: `window.speechSynthesis`. */
  mesin?: MesinSuara | null;
  /** Pembuat ucapan; bawaan `new SpeechSynthesisUtterance`. */
  buatUcapan?: (teks: string) => UcapanBrowser;
  /** Kode bahasa untuk teks tanpa Hanzi (bahasa yang sedang dipelajari). */
  bahasaBawaan?: () => string;
  /** Pembacaan otomatis boleh (mis. soal dengar tidak dimatikan). */
  autoAktif?: () => boolean;
  /** Batas menunggu daftar suara dimuat (md). */
  batasMs?: number;
  /** Rekaman tiap kalimat tokoh; bawaan daftar rekaman aplikasi. */
  cari?: typeof cariRekaman;
  /** Pemutar rekaman; null bila browser tidak bisa memutar berkas. */
  pemutar?: PemutarSuara | null;
}

/** Kecepatan bicara untuk pelajar: semuanya di bawah bawaan; telepon untuk kalimat panjang Video Call, pelan untuk melatih telinga. */
export const KECEPATAN = { normal: 0.75, telepon: 0.6, pelan: 0.5 } as const;

/** Suara lelucon dan suara lama Apple: bunyinya tidak bisa dipakai belajar. */
const SUARA_LELUCON = /^(albert|bad news|bahh|bells|boing|bubbles|cellos|wobble|deranged|fred|good news|jester|hysterical|junior|kathy|organ|ralph|superstar|princess|trinoids|whisper|zarvox)$/i;
/** Suara Eloquence (macOS/iOS): jelas seperti robot, hanya dipakai bila tidak ada yang lain. */
const SUARA_ROBOT = /^(eddy|flo|grandma|grandpa|reed|rocko|sandy|shelley)\b|\.eloquence\./i;
/** Penanda suara mutu tinggi pada nama atau alamat suara. */
const SUARA_TINGGI = /premium|enhanced|natural|neural/i;

/** Suara Google di Chrome komputer: lebih jelas daripada suara ringkas perangkat, tetapi butuh internet. */
// Nama suara Mandarin daratannya memakai spasi tak putus, jadi dicocokkan dengan \s, bukan spasi biasa.
const SUARA_GOOGLE = /^google\s/i;

/** Mutu sebuah suara: 0 tidak dipakai, 1 robot, 2 biasa, 2,5 Google online, 3 tinggi. */
function mutu(s: SuaraBrowser, daring: boolean): number {
  if (SUARA_GOOGLE.test(s.name) && s.localService !== true) return daring ? 2.5 : 0;
  if (SUARA_LELUCON.test(s.name)) return 0;
  if (SUARA_ROBOT.test(s.name) || SUARA_ROBOT.test(s.voiceURI ?? '')) return 1;
  return SUARA_TINGGI.test(`${s.name} ${s.voiceURI ?? ''}`) ? 3 : 2;
}

/** Menyeragamkan kode bahasa: huruf kecil dan "-" (Android memakai "zh_CN"). */
function seragam(kode: string): string {
  return kode.replace('_', '-').toLowerCase();
}

/** Memilih suara terbaik untuk kode bahasa; null bila tidak ada. Urutannya mutu, lalu daerah, lalu suara bawaan perangkat. */
export function pilihSuara(daftar: readonly SuaraBrowser[], bahasa: string, daring = globalThis.navigator?.onLine !== false): SuaraBrowser | null {
  const target = seragam(bahasa);
  const dasar = target.split('-')[0]!;
  const peringkat = (s: SuaraBrowser): number => {
    const k = seragam(s.lang);
    if (k.split('-')[0] !== dasar) return -1;
    // Mandarin: jangan pakai Kanton (zh-HK, yue) dan jangan anggap suara "zh" polos sebagai pilihan utama.
    // Nama "Yue" saja bukan tanda Kanton: Apple punya suara Mandarin bernama Yue.
    if (dasar === 'zh' && (k === 'zh-hk' || k.startsWith('yue') || /cantonese|粤/i.test(s.name))) return -1;
    if (k === target) return 3;
    if (dasar === 'zh' && k === 'zh-tw') return 2;
    if (dasar === 'en' && k === 'en-gb') return 2;
    return 1;
  };
  let terbaik: SuaraBrowser | null = null;
  let nilaiTerbaik = 0;
  for (const s of daftar) {
    const q = mutu(s, daring);
    const n = q * 100 + peringkat(s) * 2 + (s.localService ? 1 : 0) + (s.default ? 0.5 : 0);
    if (peringkat(s) > 0 && q > 0 && n > nilaiTerbaik) { terbaik = s; nilaiTerbaik = n; }
  }
  return terbaik;
}

/** Layanan suara untuk layar. Mengikuti antarmuka `SpeechPort`. */
export class SpeechService implements SpeechPort {
  private readonly mesin: MesinSuara | null;
  private readonly buatUcapan: (teks: string) => UcapanBrowser;
  private readonly bahasaBawaan: () => string;
  private readonly autoAktif: () => boolean;
  private daftar: SuaraBrowser[] = [];
  /** Daftar suara sudah dianggap final: ada isinya, `voiceschanged` datang, atau batas waktu lewat. */
  private dimuat = false;
  private terbuka = false;
  private readonly cari: typeof cariRekaman;
  private readonly pemutar: PemutarSuara | null;
  /** Naik tiap bacaan baru atau berhenti, supaya rangkaian rekaman lama tidak melanjutkan diri. */
  private rangkaian = 0;
  private readonly menunggu: Array<() => void> = [];

  constructor(pilihan: PilihanSuara = {}) {
    this.mesin = pilihan.mesin !== undefined ? pilihan.mesin : (globalThis.speechSynthesis as unknown as MesinSuara | undefined) ?? null;
    this.buatUcapan = pilihan.buatUcapan ?? ((teks) => new SpeechSynthesisUtterance(teks) as unknown as UcapanBrowser);
    this.bahasaBawaan = pilihan.bahasaBawaan ?? (() => 'zh-CN');
    this.autoAktif = pilihan.autoAktif ?? (() => true);
    this.cari = pilihan.cari ?? cariRekaman;
    this.pemutar = pilihan.pemutar !== undefined ? pilihan.pemutar : typeof Audio === 'function' ? (new Audio() as unknown as PemutarSuara) : null;
    if (!this.mesin) { this.dimuat = true; return; }
    this.segarkan();
    this.mesin.addEventListener('voiceschanged', () => { this.segarkan(); this.selesaiMemuat(); });
    if (this.daftar.length > 0) this.dimuat = true;
    else setTimeout(() => this.selesaiMemuat(), pilihan.batasMs ?? 1500);
  }

  /** Browser punya mesin suara. */
  get supported(): boolean { return this.mesin !== null; }

  /** Membaca ulang daftar suara dari mesin. */
  private segarkan(): void {
    this.daftar = this.mesin?.getVoices() ?? [];
  }

  /** Menandai daftar final dan membangunkan yang menunggu. */
  private selesaiMemuat(): void {
    this.dimuat = true;
    for (const f of this.menunggu.splice(0)) f();
  }

  ready(): Promise<void> {
    if (this.dimuat) return Promise.resolve();
    return new Promise((selesai) => this.menunggu.push(selesai));
  }

  /**
   * Apakah ada suara untuk bahasa itu. Sebelum daftar siap dianggap ada (jangan menuduh dulu).
   * Daftar yang sama sekali kosong dianggap "tidak diketahui" dan diperlakukan ada: sebagian browser
   * (Chrome Android) bisa bicara walau daftarnya kosong.
   */
  hasVoice(bahasa: string): boolean {
    if (!this.mesin) return false;
    if (!this.dimuat) return true;
    this.segarkan();
    if (this.daftar.length === 0) return true;
    return pilihSuara(this.daftar, bahasa) !== null;
  }

  /** Bahasa suara untuk sebuah teks: kana Jepang; Hanzi Mandarin kecuali sedang belajar Jepang; selain itu bahasa belajar. */
  private bahasaUntuk(teks: string, bahasa?: string): string {
    if (bahasa !== undefined) return bahasa;
    if (adaKana(teks)) return 'ja-JP';
    const bawaan = this.bahasaBawaan();
    return adaHanzi(teks) && bawaan !== 'ja-JP' ? 'zh-CN' : bawaan;
  }

  /** Membuat ucapan siap bunyi. */
  private siapkan(teks: string, bahasa: string, laju: number): UcapanBrowser {
    const u = this.buatUcapan(teks);
    u.lang = bahasa;
    u.rate = laju;
    u.pitch = 1;
    u.volume = 1;
    const suara = pilihSuara(this.daftar, bahasa);
    if (suara) u.voice = suara;
    return u;
  }

  /** Menghentikan bacaan sebelumnya bila masih jalan (supaya antrean tidak menumpuk). */
  private bersihkan(): void {
    this.rangkaian++;
    this.pemutar?.pause();
    if (this.mesin && (this.mesin.speaking || this.mesin.pending)) this.mesin.cancel();
  }

  /** Memutar rekaman kalimat demi kalimat; yang belum direkam atau gagal dibaca suara perangkat. */
  private rangkai(bagian: ReturnType<typeof cariRekaman>, bahasa: string, pelan: boolean, selesai?: () => void): void {
    const nomor = this.rangkaian;
    const main = (i: number): void => {
      if (nomor !== this.rangkaian) return;
      const b = bagian[i];
      if (!b) { selesai?.(); return; }
      let sudah = false;
      const lanjut = (): void => main(i + 1);
      const perangkat = (): void => {
        if (sudah || nomor !== this.rangkaian) return;
        sudah = true;
        const u = this.siapkan(b.kalimat, bahasa, pelan ? KECEPATAN.pelan : KECEPATAN.telepon);
        u.onend = u.onerror = lanjut;
        this.mesin?.speak(u);
      };
      const p = this.pemutar!;
      if (!b.alamat) { perangkat(); return; }
      p.src = b.alamat;
      p.playbackRate = pelan ? 0.75 : 1;
      p.onended = lanjut;
      p.onerror = perangkat;
      p.play()?.catch(perangkat);
    };
    main(0);
  }

  /** Rekaman tiap kalimat; pelajaran (tanpa tokoh) memakai suara wanita bahasa itu. */
  private rekaman(teks: string, bahasa: string, suara = `${bahasa.slice(0, 2)}-w`): ReturnType<typeof cariRekaman> {
    return this.pemutar ? this.cari(suara, teks) : [];
  }

  speak(teks: string, opsi: { pelan?: boolean; santai?: boolean; suara?: string; bahasa?: string; selesai?: () => void; perangkat?: boolean } = {}): void {
    if (!this.mesin || teks.trim() === '') return;
    try {
      this.segarkan();
      this.bersihkan();
      const laju = opsi.pelan ? KECEPATAN.pelan : opsi.santai ? KECEPATAN.telepon : KECEPATAN.normal;
      const bahasa = this.bahasaUntuk(teks, opsi.bahasa);
      // `perangkat`: pakai suara bawaan walau ada rekamannya.
      const rekaman = opsi.perangkat ? [] : this.rekaman(teks, bahasa, opsi.suara);
      if (rekaman.some((b) => b.alamat)) { this.rangkai(rekaman, bahasa, opsi.pelan === true, opsi.selesai); return; }
      const antrean = (opsi.santai ? teksSuaraPerKalimat(teks) : [teks]).map((k) => this.siapkan(k, bahasa, laju));
      // Selesai (kalimat terakhir) atau terputus sama-sama berarti tokoh sudah berhenti bicara.
      if (opsi.selesai) {
        for (const u of antrean) u.onerror = opsi.selesai;
        antrean.at(-1)!.onend = opsi.selesai;
      }
      for (const u of antrean) this.mesin.speak(u);
    } catch {
      // Suara hanya pelengkap: galat mesin tidak boleh menjatuhkan pelajaran.
    }
  }

  speakAuto(teks: string, bahasa?: string, selesai?: () => void): void {
    if (this.autoAktif()) this.speak(teks, { bahasa, selesai });
  }

  speakSequence(daftar: readonly string[], bahasa?: string): void {
    if (!this.mesin) return;
    try {
      this.segarkan();
      this.bersihkan();
      const rekaman = daftar.flatMap((t) => this.rekaman(t, this.bahasaUntuk(t, bahasa)));
      if (rekaman.some((b) => b.alamat)) { this.rangkai(rekaman, this.bahasaUntuk(daftar.join(''), bahasa), false); return; }
      for (const t of daftar) if (t.trim() !== '') this.mesin.speak(this.siapkan(t, this.bahasaUntuk(t, bahasa), KECEPATAN.normal));
    } catch {
      // lihat `speak`
    }
  }

  stop(): void {
    try { this.rangkaian++; this.pemutar?.pause(); this.mesin?.cancel(); } catch { /* diabaikan */ }
  }

  /** Dari ketukan pertama: ucapan senyap membuka kunci suara di iOS Safari. Hanya sekali. */
  unlock(): void {
    if (!this.mesin || this.terbuka) return;
    this.terbuka = true;
    // iOS: pemutar rekaman juga harus pernah dibunyikan dari ketukan; efek pendek diputar lalu langsung dijeda.
    if (this.pemutar) {
      this.pemutar.src = 'sounds/correct.wav';
      this.pemutar.play()?.catch(() => {});
      this.pemutar.pause();
    }
    try {
      const u = this.buatUcapan(' ');
      u.volume = 0;
      u.lang = this.bahasaBawaan();
      this.mesin.speak(u);
    } catch {
      // diabaikan
    }
  }
}
