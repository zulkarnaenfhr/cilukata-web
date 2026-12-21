// Lawan bicara tanpa AI yang mengikuti naskah: percakapan unit materi, obrolan bebas sederhana,
// atau satu babak cerita panjang. Padanan `ScriptedConversationEngine` di iOS. Semuanya di perangkat.
import type { AppLanguage } from '@base/entity/app-language.model';
import type { DialogLine } from '@base/entity/course.model';
import { applyLearnerName, speakerName, type LearnerName } from '@base/entity/learner-name.model';
import { PEMBICARA_PELAJAR, type CeritaPanjang, type DataPanggilan, type Giliran, type Kalimat, type MesinPercakapan, type Tokoh, type Topik } from '@base/entity/panggilan.model';
import type { PinyinTable } from '@base/entity/pinyin-table.model';
import { pesan } from '@base/helper/message/id.message';
import { tulisanJepang } from '@base/helper/util/furigana.util';
import { adaHanzi } from '@base/helper/util/teks.util';
import { babakSah, barisBabak } from './cerita-panjang.service';
import { cocokJepang } from './japanese-grader.service';
import { SpeechGrader } from './speech-grader.service';
import { isPinyin, jawabanKosong, mintaUlang } from './teks-panggilan.service';

/** Tokoh yang sapaannya ("您" / guru) tidak cocok ditukar dengan teman sebaya. */
const GURU = new Set(['张老师', 'Mr. Brown']);

/** Bagian kalimat yang cukup panjang untuk berdiri sendiri sebagai jawaban. */
function bagian(penilai: SpeechGrader, kalimat: string): string[] {
  return kalimat.split(/[，。！？、；,.!?;]/).filter((k) => k !== '' && penilai.syllables(k).length >= 3);
}

/** Terima jawaban yang mirip, satu bagian kalimat yang utuh, atau pola yang sama dengan data diri pelajar. */
export function jawabanCocok(penilai: SpeechGrader, ucap: string, harap: string): boolean {
  const nilai = penilai.syllables(harap).length === 0 ? 1 : penilai.score(ucap, harap);
  if (penilai.passes(nilai, harap)) return true;
  if (bagian(penilai, harap).some((k) => penilai.score(ucap, k) >= 0.8)) return true;
  const s = penilai.syllables(ucap);
  const e = penilai.syllables(harap);
  return nilai >= 0.4 && s.length >= 3 && e.length >= 3 && s[0] === e[0] && s[1] === e[1];
}

/** Dialog dua orang dengan tokoh bernama lain: namanya diganti tokoh yang ditelepon. */
export function gantiTokoh(dialog: readonly DialogLine[], tokoh: Tokoh, saya: string, nama: DataPanggilan['nama']): readonly DialogLine[] {
  const lain = new Set(dialog.map((l) => l.speaker).filter((s) => s !== saya));
  const [lama] = lain;
  if (lain.size !== 1 || lama === undefined || lama === tokoh.hz) return dialog;
  const o = nama[lama];
  const n = nama[tokoh.hz];
  if (!o || !n || GURU.has(lama) || GURU.has(tokoh.hz) || dialog.some((l) => l.hz.includes(tokoh.hz))) return dialog;
  return dialog.map((l) => ({
    speaker: l.speaker === lama ? tokoh.hz : l.speaker,
    hz: l.hz.split(lama).join(tokoh.hz),
    py: o.py === '' ? (l.py ?? '') : (l.py ?? '').split(o.py).join(n.py),
    id: l.id.split(o.id).join(n.id),
  }));
}

/** Bahan bersama semua naskah. */
export interface BahanNaskah {
  tokoh: Tokoh;
  bahasa: AppLanguage;
  pelajar: LearnerName;
  data: DataPanggilan;
  tabel: PinyinTable;
  /** Mode Anak: pinyin boleh diketik tanpa nada. */
  dibatasi: boolean;
  /** Bilangan acak 0..1 (hanya bila tak ada percakapan yang memuat pelajar). */
  acak?: () => number;
}

/** Naskah: tokoh mengucapkan barisnya, pelajar menjawab dengan baris berikutnya. */
export class NaskahPercakapan implements MesinPercakapan {
  readonly jenis = 'skenario';
  private readonly penilai: SpeechGrader;
  private readonly inggris: boolean;
  /** Jepang: jawaban dinilai dari bunyi (kanji, kana, atau romaji), dan kalimat memakai furigana. */
  private readonly jepang: boolean;
  private baris: readonly DialogLine[] = [];
  private peranPelajar = '';
  private posisi = 0;
  private percobaan = 0;
  private diharapkan: DialogLine | null = null;
  private terakhir: Giliran | null = null;
  private cerita: CeritaPanjang | null = null;
  private babak = 1;

  constructor(private readonly bahan: BahanNaskah & { topik?: Topik; cerita?: CeritaPanjang; babak?: number }) {
    this.penilai = new SpeechGrader(bahan.tabel);
    this.inggris = bahan.bahasa === 'english';
    this.jepang = bahan.bahasa === 'japanese';
    if (bahan.cerita) {
      this.cerita = bahan.cerita;
      this.babak = babakSah(bahan.cerita, bahan.babak ?? 1);
      this.peranPelajar = PEMBICARA_PELAJAR;
      this.muatBabak();
    } else {
      this.pilihDialog(bahan.topik!);
    }
  }

  /** Baris babak cerita yang sedang jalan. */
  private muatBabak(): void {
    const { tokoh, pelajar, data, tabel } = this.bahan;
    this.baris = barisBabak(this.cerita!, this.babak, tokoh, pelajar, data, tabel);
  }

  /** Naskah obrolan bebas sederhana (bila topik tidak punya percakapan), memakai nama pelajar. */
  private naskahBebas(): DialogLine[] {
    const { data, bahasa, pelajar } = this.bahan;
    const ganti = (t: string) => applyLearnerName(pelajar, t);
    return data.skenario[bahasa].bebas.map((l) => ({ speaker: ganti(l.speaker), hz: ganti(l.hz), py: ganti(l.py), id: ganti(l.id) }));
  }

  /** Memilih percakapan yang memuat pelajar, mengutamakan percakapan dua orang dengan tokoh ini. */
  private pilihDialog(topik: Topik): void {
    const { tokoh, bahasa, pelajar, data } = this.bahan;
    const saya = speakerName(pelajar, bahasa);
    const daftar: readonly (readonly DialogLine[])[] = topik.percakapan.length > 0 ? topik.percakapan : [this.naskahBebas()];
    const adaSaya = (d: readonly DialogLine[]) => d.some((l) => l.speaker === saya);
    const duaOrang = daftar.filter((d) => d.length >= 3 && new Set(d.map((l) => l.speaker)).size === 2 && adaSaya(d));
    const pilih = duaOrang.find((d) => d.some((l) => l.speaker === tokoh.hz))
      ?? duaOrang[0]
      ?? daftar.find((d) => adaSaya(d) && d.length >= 3)
      ?? daftar[Math.floor((this.bahan.acak ?? Math.random)() * daftar.length)]!;
    this.baris = gantiTokoh(pilih, tokoh, saya, data.nama);
    this.peranPelajar = adaSaya(pilih) ? saya : (pilih[1]?.speaker ?? '');
  }

  mulai(): Giliran {
    this.posisi = 0;
    return this.maju();
  }

  /** Kalimat pertama babak berikutnya; null bila babak ini belum selesai atau sudah yang terakhir. */
  babakBerikutnya(): Giliran | null {
    if (!this.cerita || !this.terakhir?.akhirBabak || this.babak >= this.cerita.babak.length) return null;
    this.babak++;
    this.muatBabak();
    this.posisi = 0;
    return this.maju();
  }

  /** Menilai ucapan pelajar terhadap baris yang diharapkan, lalu maju atau minta coba lagi. */
  balas(teks: string): Giliran {
    // Cerita menunggu di antara babak, dan jawaban kosong tidak memajukannya.
    if (this.cerita && this.terakhir && (this.diharapkan === null || jawabanKosong(teks))) return this.terakhir;
    const harap = this.diharapkan;
    if (!harap) return this.pamit([], [], []);
    const { data } = this.bahan;
    const minta = this.jepang ? data.mintaUlang : { zh: data.mintaUlang.zh, en: data.mintaUlang.en };
    if (mintaUlang(teks, minta) && !mintaUlang(harap.hz, minta) && this.terakhir) {
      return { ...this.terakhir, tugas: pesan('panggilan.tugas', { arti: harap.id }) };
    }
    if (this.cocok(teks, harap) || this.ketikanPinyin(teks, harap)) {
      this.percobaan = 0;
      this.posisi++;
      return this.maju();
    }
    this.percobaan++;
    // Tulisan tanpa furigana untuk ditampilkan (kanji dan kana), seperti yang diketik pelajar.
    const tulisan = this.jepang ? tulisanJepang(harap.hz) : harap.hz;
    const jawaban = harap.py ? `${tulisan} (${harap.py})` : tulisan;
    if (this.percobaan >= 2) {
      this.percobaan = 0;
      this.posisi++;
      return { ...this.maju(), koreksi: pesan('panggilan.koreksi.lewati', { jawaban }) };
    }
    const ulang = data.skenario[this.bahan.bahasa].ulangi;
    return {
      ...ulang,
      koreksi: pesan('panggilan.koreksi.hampir', { jawaban: this.inggris ? harap.hz : jawaban }),
      tugas: pesan('panggilan.tugas', { arti: harap.id }),
      saran: [this.saran(harap)],
      tamat: false,
      akhirBabak: false,
      rangkuman: [],
    };
  }

  /** Jawaban cocok dengan baris yang diharapkan. Jepang dinilai dari bunyinya, bahasa lain seperti biasa. */
  private cocok(teks: string, harap: DialogLine): boolean {
    if (this.jepang) return cocokJepang(teks, harap.hz);
    return jawabanCocok(this.penilai, teks, harap.hz);
  }

  /** Di Mode Anak pinyin boleh diketik tanpa spasi, untuk seluruh kalimat atau satu bagiannya. */
  private ketikanPinyin(teks: string, harap: DialogLine): boolean {
    if (!this.bahan.dibatasi || this.inggris || this.jepang || adaHanzi(teks)) return false;
    return isPinyin(teks, harap.hz, harap.py ?? '', this.penilai)
      || bagian(this.penilai, harap.hz).some((k) => isPinyin(teks, k, '', this.penilai));
  }

  /** Contoh jawaban dari satu baris naskah. */
  private saran(l: DialogLine): Kalimat {
    return { hz: l.hz, py: l.py ?? '', id: l.id };
  }

  /** Mengucapkan semua baris lawan bicara sampai giliran pelajar. */
  private maju(): Giliran {
    const hz: string[] = [];
    const py: string[] = [];
    const id: string[] = [];
    while (this.posisi < this.baris.length && this.baris[this.posisi]!.speaker !== this.peranPelajar) {
      const l = this.baris[this.posisi++]!;
      hz.push(l.hz);
      py.push(l.py ?? '');
      id.push(l.id);
    }
    const harap = this.baris[this.posisi];
    if (!harap) {
      this.diharapkan = null;
      if (!this.cerita) return this.pamit(hz, py, id);
      return this.catat({
        hz: hz.join(''), py: py.join(' '), id: id.join(' '), koreksi: '', saran: [],
        tamat: this.babak === this.cerita.babak.length, akhirBabak: true, rangkuman: [],
      });
    }
    this.diharapkan = harap;
    if (hz.length === 0) {
      const g = this.bahan.data.skenario[this.bahan.bahasa].giliran;
      hz.push(g.hz);
      py.push(g.py);
      id.push(g.id);
    }
    return this.catat({
      hz: hz.join(this.inggris ? ' ' : ''), py: this.inggris ? '' : py.join(' '), id: id.join(' '), koreksi: '',
      tugas: pesan('panggilan.tugas', { arti: harap.id }), saran: [this.saran(harap)],
      tamat: false, akhirBabak: false, rangkuman: [],
    });
  }

  /** Mengingat giliran terakhir. */
  private catat(g: Giliran): Giliran {
    this.terakhir = g;
    return g;
  }

  /** Kalimat penutup bila naskah habis, didahului baris tokoh yang tersisa. */
  private pamit(hz: string[], py: string[], id: string[]): Giliran {
    const p = this.bahan.data.skenario[this.bahan.bahasa].pamit;
    const sela = this.inggris ? ' ' : '';
    return {
      hz: hz.length ? hz.join(sela) + sela + p.hz : p.hz,
      py: this.inggris ? '' : hz.length ? `${py.join(' ')} ${p.py}` : p.py,
      id: hz.length ? `${id.join(' ')} ${p.id}` : p.id,
      koreksi: '', saran: [], tamat: true, akhirBabak: false, rangkuman: [],
    };
  }
}
