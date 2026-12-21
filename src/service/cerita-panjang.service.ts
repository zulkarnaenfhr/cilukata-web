// Cerita panjang di Video Call: lima babak. Padanan `CallStory` dan `StoryRun` di iOS.
import type { DialogLine } from '@base/entity/course.model';
import { ORIGINAL_NAME, type LearnerName } from '@base/entity/learner-name.model';
import type { CeritaPanjang, DataPanggilan, Giliran, Tokoh } from '@base/entity/panggilan.model';
import type { PinyinTable } from '@base/entity/pinyin-table.model';
import { normalisasiPinyin } from './teks-panggilan.service';

/** Nomor babak yang ada; selain itu mulai dari babak 1. */
export function babakSah(cerita: CeritaPanjang, babak: number): number {
  return Number.isInteger(babak) && babak >= 1 && babak <= cerita.babak.length ? babak : 1;
}

/** Nama yang salah didengar tokoh; selalu berbeda dari nama pelajar (nada dan spasi diabaikan). */
export function namaSalahDengar(pelajar: LearnerName, data: DataPanggilan, tabel: PinyinTable): LearnerName {
  const [utama, cadangan] = data.salahDengar as [LearnerName, LearnerName];
  const sama = [tabel.teks(pelajar.hz), pelajar.py, pelajar.id].some((x) => normalisasiPinyin(x) === normalisasiPinyin(utama.py));
  return sama ? cadangan : utama;
}

/** Kalimat satu babak (mulai dari 1) dengan nama tokoh dan pelajar yang sebenarnya. */
export function barisBabak(cerita: CeritaPanjang, babak: number, tokoh: Tokoh, pelajar: LearnerName, data: DataPanggilan, tabel: PinyinTable): DialogLine[] {
  const salah = namaSalahDengar(pelajar, data, tabel);
  const nama = data.nama[tokoh.hz] ?? { py: tabel.teks(tokoh.hz), id: tokoh.nama };
  /** Mengisi penanda {tokoh} dan {salah}; nama pelajar diganti terakhir supaya isinya tidak ikut diganti lagi. */
  const isi = (teks: string, t: string, s: string, asli: string, me: string): string =>
    teks.split('{tokoh}').join(t).split('{salah}').join(s).split(asli).join(me);
  return cerita.babak[babakSah(cerita, babak) - 1]!.baris.map((l) => ({
    speaker: l.speaker,
    hz: isi(l.hz, tokoh.hz, salah.hz, ORIGINAL_NAME.hz, pelajar.hz),
    py: isi(l.py, nama.py, salah.py, ORIGINAL_NAME.py, pelajar.py),
    id: isi(l.id, nama.id, salah.id, ORIGINAL_NAME.id, pelajar.id),
  }));
}

/** Babak yang sedang berjalan dalam satu telepon. */
export class JalanCerita {
  private nomor: number;
  private keadaan: 'jalan' | 'menunggu' | 'habis' = 'jalan';

  /** Memulai dari babak yang diminta, dijepit ke rentang babak yang ada. */
  constructor(readonly cerita: CeritaPanjang, babak: number) {
    this.nomor = babakSah(cerita, babak);
  }

  get babak(): number { return this.nomor; }
  get jumlah(): number { return this.cerita.babak.length; }
  get judul(): string { return this.cerita.babak[this.nomor - 1]!.judul; }
  get judulBerikut(): string | undefined { return this.cerita.babak[this.nomor]?.judul; }
  /** Babak selesai dan pelajar belum memilih Lanjut atau Berhenti dulu. */
  get menunggu(): boolean { return this.keadaan === 'menunggu'; }
  /** Babak terakhir selesai dalam telepon ini. */
  get tamat(): boolean { return this.keadaan === 'habis' && this.nomor === this.jumlah; }

  /** Dipanggil saat kalimat tokoh selesai. Memberi nomor babak yang baru selesai, hanya sekali per babak. */
  selesai(giliran: Giliran): number | null {
    if (!giliran.akhirBabak || this.keadaan !== 'jalan') return null;
    this.keadaan = giliran.tamat ? 'habis' : 'menunggu';
    return this.nomor;
  }

  /** Lanjut. `false` bila tidak sedang menunggu pilihan, misalnya ketuk ganda. */
  lanjut(): boolean {
    if (!this.menunggu) return false;
    this.nomor++;
    this.keadaan = 'jalan';
    return true;
  }

  /** Berhenti dulu. `false` bila tidak sedang menunggu pilihan. */
  berhenti(): boolean {
    if (!this.menunggu) return false;
    this.keadaan = 'habis';
    return true;
  }
}
