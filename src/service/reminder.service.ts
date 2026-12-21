// Pengingat belajar harian. Web tidak bisa menjadwalkan notifikasi tanpa server, jadi pengingat hanya muncul selama
// halaman Cilukata masih terbuka: tiap 30 detik (dan saat tab dilihat lagi) diperiksa apakah jam yang dipilih baru
// saja terlewati. Pesannya bergantian per hari, sama dengan `DailyReminder.swift` iOS (tanpa ajakan Video Call).
import { languageInfo, type AppLanguage } from '@base/entity/app-language.model';
import type { IzinNotif, NotifPort } from '@base/entity/notif-port.model';
import { pesan, type KunciPesan } from '@base/helper/message/id.message';
import type { KeyValueStore } from '@base/security/storage.service';
import { storageKey } from '@base/security/versioned-store.service';
import { ProgressStore } from './progress-store.service';

/** Jeda antar pemeriksaan (md). */
export const JEDA_PERIKSA = 30_000;

/** Hari terakhir pengingat tampil. Kunci sendiri supaya pemeriksaan latar tidak pernah menimpa data kemajuan. */
const KUNCI_TAMPIL = storageKey('pengingat');

/** Ajakan ringan yang bergantian, tanpa menyinggung hari beruntun. */
const AJAKAN: readonly [KunciPesan, KunciPesan][] = [
  ['pengingat.ajakan.1.judul', 'pengingat.ajakan.1.isi'],
  ['pengingat.ajakan.2.judul', 'pengingat.ajakan.2.isi'],
  ['pengingat.ajakan.3.judul', 'pengingat.ajakan.3.isi'],
  ['pengingat.ajakan.4.judul', 'pengingat.ajakan.4.isi'],
  ['pengingat.ajakan.5.judul', 'pengingat.ajakan.5.isi'],
  ['pengingat.ajakan.6.judul', 'pengingat.ajakan.6.isi'],
];

/** Urutan hari dalam setahun (1 Januari = 1). */
export function hariKe(tanggal: Date): number {
  const awal = Date.UTC(tanggal.getFullYear(), 0, 1);
  return (Date.UTC(tanggal.getFullYear(), tanggal.getMonth(), tanggal.getDate()) - awal) / 86_400_000 + 1;
}

/** Judul dan isi pengingat hari ini. */
export function pesanPengingat(tanggal: Date, bahasa: AppLanguage): { judul: string; isi: string } {
  const [judul, isi] = AJAKAN[hariKe(tanggal) % AJAKAN.length]!;
  const param = { bahasa: languageInfo(bahasa).name };
  return { judul: pesan(judul, param), isi: pesan(isi, param) };
}

/** Bahan pengingat. */
export interface BahanPengingat {
  storage: KeyValueStore;
  notif: NotifPort;
  /** Kemajuan sesi ini; dipakai jamnya dan untuk tahu kapan pengaturan diubah. */
  progress: ProgressStore;
}

/** Penjaga jam pengingat selama halaman terbuka. */
export class Pengingat {
  private terakhir: number;
  private atur: string;

  constructor(private readonly bahan: BahanPengingat) {
    this.terakhir = bahan.progress.clock().getTime();
    this.atur = this.kunciAtur();
    // Pengaturan diubah: jam yang sudah lewat hari ini tidak langsung memicu pengingat.
    bahan.progress.subscribe(() => {
      const kini = this.kunciAtur();
      if (kini === this.atur) return;
      this.atur = kini;
      this.terakhir = bahan.progress.clock().getTime();
    });
  }

  private kunciAtur(): string {
    return `${this.bahan.progress.reminderOn}|${this.bahan.progress.reminderMinutes}`;
  }

  /** Mengirim pengingat bila jamnya terlewati sejak pemeriksaan terakhir. true bila terkirim. */
  async periksa(): Promise<boolean> {
    const sekarang = this.bahan.progress.clock();
    const sebelum = this.terakhir;
    this.terakhir = sekarang.getTime();
    const menit = this.bahan.progress.reminderMinutes;
    const sasaran = new Date(sekarang.getFullYear(), sekarang.getMonth(), sekarang.getDate(), Math.floor(menit / 60), menit % 60).getTime();
    if (!this.bahan.progress.reminderOn || !(sebelum < sasaran && sasaran <= sekarang.getTime())) return false;
    if (this.bahan.notif.izin() !== 'granted') return false;
    // Dibaca ulang dari penyimpanan: tab lain bisa sudah belajar, mematikan pengingat, atau sudah mengirimnya.
    const baru = new ProgressStore({ storage: this.bahan.storage, clock: this.bahan.progress.clock });
    const hari = sekarang.toDateString();
    if (!baru.reminderOn || baru.todayXP >= baru.dailyGoal || this.bahan.storage.getItem(KUNCI_TAMPIL) === hari) return false;
    this.bahan.storage.setItem(KUNCI_TAMPIL, hari);
    const { judul, isi } = pesanPengingat(sekarang, baru.language);
    await this.bahan.notif.tampilkan(judul, isi);
    return true;
  }

  /** Mulai memeriksa berkala dan saat tab dilihat lagi. Mengembalikan fungsi berhenti. */
  mulai(win: Pick<Window, 'setInterval' | 'clearInterval' | 'document'>): () => void {
    const cek = (): void => { void this.periksa(); };
    const id = win.setInterval(cek, JEDA_PERIKSA);
    win.document.addEventListener('visibilitychange', cek);
    return () => {
      win.clearInterval(id);
      win.document.removeEventListener('visibilitychange', cek);
    };
  }
}

/** Notifikasi milik jendela browser. Lewat service worker bila ada (Chrome Android hanya mau cara itu). */
export function buatNotifBrowser(win: Window): NotifPort {
  const api = (win as { Notification?: typeof Notification }).Notification;
  return {
    didukung: api !== undefined,
    izin: (): IzinNotif => api?.permission ?? 'denied',
    async minta() {
      try {
        return (await api?.requestPermission()) ?? 'denied';
      } catch {
        return 'denied';
      }
    },
    async tampilkan(judul, isi) {
      if (!api) return;
      const pilihan = { body: isi, tag: 'cilukata-pengingat' };
      try {
        const daftar = await win.navigator.serviceWorker?.getRegistration();
        if (daftar) await daftar.showNotification(judul, pilihan);
        else new api(judul, pilihan);
      } catch {
        // Browser menolak menampilkan: pengingat memang hanya sebisanya.
      }
    },
  };
}
