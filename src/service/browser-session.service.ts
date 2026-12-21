// Menyusun sesi untuk browser sungguhan: penyimpanan localStorage, suara bawaan perangkat, dan efek wav.
// Dipisah dari `main.ts` supaya bisa dites dengan mesin suara dan pemutar palsu.
import { defaultStorage, type KeyValueStore } from '@base/security/storage.service';
import { buatPwaBrowser, PwaService } from './pwa.service';
import { pembuatMesinBrowser, RecognitionService, type PembuatMesin } from './recognition.service';
import { SoundFX, type PemutarBerkas } from './sound-fx.service';
import { SpeechService, type MesinSuara, type UcapanBrowser } from './speech.service';
import { PetunjukPasang, lingkunganDariJendela } from './petunjuk-pasang.service';
import { buatNotifBrowser, Pengingat } from './reminder.service';
import { Session } from './session.service';

/** Bahan yang bisa diganti saat membuat sesi browser (tes memberi tiruan). */
export interface BahanBrowser {
  storage?: KeyValueStore;
  mesin?: MesinSuara | null;
  /** Pembuat ucapan; bawaan `new SpeechSynthesisUtterance`. */
  buatUcapan?: (teks: string) => UcapanBrowser;
  buatPemutar?: (url: string) => PemutarBerkas;
  /** Awalan alamat efek wav. */
  dasarEfek?: string;
  /** Jendela tempat pembuka kunci suara dipasang. */
  win?: Window;
  batasMs?: number;
  /** Pembuat mesin pengenal ucapan; null berarti browser tidak punya. Bawaan: dari jendela browser. */
  mesinPengenal?: PembuatMesin | null;
  /** PWA; bawaan: service worker milik browser (belum mendaftar sampai `mulaiPwa()` dipanggil). */
  pwa?: PwaService;
}

/** Sesi browser beserta fungsi memasang pembuka kunci suara (ketukan pertama). */
export interface SesiBrowser {
  session: Session;
  /** Memasang pendengar sekali jalan: ketukan atau tombol pertama membuka kunci suara (aturan iOS Safari). */
  pasangPembukaSuara(): void;
  /** Mendaftarkan service worker (hanya dipanggil pada hasil build, bukan server pengembangan). */
  mulaiPwa(): void;
  /** Mulai menjaga jam pengingat harian selama halaman terbuka. */
  mulaiPengingat(): void;
}

/** Membuat sesi untuk browser. */
export function buatSesiBrowser(bahan: BahanBrowser = {}): SesiBrowser {
  const win = bahan.win ?? window;
  // `session` dipakai oleh pembaca bahasa dan penentu izin di bawah, yang baru dipanggil sesudah sesi jadi.
  let session!: Session;
  const speech = new SpeechService({
    ...(bahan.mesin !== undefined ? { mesin: bahan.mesin } : {}),
    ...(bahan.buatUcapan ? { buatUcapan: bahan.buatUcapan } : {}),
    ...(bahan.batasMs !== undefined ? { batasMs: bahan.batasMs } : {}),
    bahasaBawaan: () => session.voiceLanguage,
    autoAktif: () => !session.listeningOff,
  });
  const sound = new SoundFX({
    dasar: bahan.dasarEfek ?? `${import.meta.env?.BASE_URL ?? './'}sounds/`,
    ...(bahan.buatPemutar ? { buat: bahan.buatPemutar } : {}),
    aktif: () => session.soundEffectsOn && !session.listeningOff,
  });
  const recognizer = new RecognitionService(bahan.mesinPengenal !== undefined ? bahan.mesinPengenal : pembuatMesinBrowser(win));
  const pwa = bahan.pwa ?? buatPwaBrowser(win);
  const storage = bahan.storage ?? defaultStorage();
  const notif = buatNotifBrowser(win);
  session = new Session({ storage, speech, sound, recognizer, pwa, notif, petunjukPasang: new PetunjukPasang(storage, () => lingkunganDariJendela(win)) });
  // Tab lain menulis, atau halaman dipulihkan dari cache browser (saat itu peristiwa `storage` tidak sampai).
  for (const jenis of ['storage', 'pageshow']) win.addEventListener?.(jenis, () => session.segarkan());
  return {
    session,
    pasangPembukaSuara() {
      const buka = (): void => {
        speech.unlock();
        for (const j of ['pointerdown', 'keydown', 'touchend']) win.removeEventListener(j, buka, true);
      };
      for (const j of ['pointerdown', 'keydown', 'touchend']) win.addEventListener(j, buka, true);
    },
    mulaiPwa() { void pwa.mulai(); },
    mulaiPengingat() { new Pengingat({ storage, notif, progress: session.progress }).mulai(win); },
  };
}
