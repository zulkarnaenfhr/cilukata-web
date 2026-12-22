// Latihan bercerita bahasa Inggris tanpa AI: tokoh bertanya selangkah demi selangkah, menerima jawaban bebas yang
// cukup panjang, memberi tips singkat, lalu meminta cerita ulang. Padanan `StoryCoach` dan `StoryConversationEngine` di iOS.
import type { CeritaInggris, DataPanggilan, DataPelatih, Giliran, Kalimat, LangkahCerita, MesinPercakapan } from '@base/entity/panggilan.model';
import { pesan } from '@base/helper/message/id.message';
import { adaHanzi } from '@base/helper/util/teks.util';
import { jawabanCocok } from './kecocokan-jawaban.service';
import type { SpeechGrader } from './speech-grader.service';
import { mintaUlang } from './teks-panggilan.service';

/** Kata tanya atau kata bantu di awal kalimat yang menandakan pertanyaan. */
const AWAL_TANYA = ['what', 'where', 'when', 'who', 'why', 'how', 'which', 'do', 'does', 'did', 'are', 'is', 'can',
  'could', 'would', 'will', 'have', 'has', 'should'];

/** Menambah tanda baca akhir bila belum ada. */
export function beriTandaBaca(teks: string): string {
  const t = teks.trim();
  if (t === '' || '.!?'.includes(t.at(-1)!)) return t;
  return t + (t.includes('?') || AWAL_TANYA.includes(t.toLowerCase().split(' ')[0]!) ? '?' : '.');
}

/** Memecah kalimat jadi kata huruf kecil. */
export function kataCerita(teks: string): string[] {
  return teks.toLowerCase().replace(/’/g, "'").split(/[^\p{L}']+/u).filter(Boolean);
}

/** Kalimat bebas yang cukup panjang dan bukan Hanzi. */
function jawabanBebas(teks: string, minimal: number): boolean {
  return !adaHanzi(teks) && kataCerita(teks).filter((k) => k.length > 1 || k === 'i' || k === 'a').length >= minimal;
}

/** Apakah kalimat memakai bentuk lampau. */
function pakaiLampau(teks: string, p: DataPelatih): boolean {
  const lampau = new Set([...Object.values(p.lampauTakBeraturan), ...p.sudahLampau]);
  return kataCerita(teks).some((k) => lampau.has(k) || (k.endsWith('ed') && k.length > 3 && !p.bukanLampau.includes(k)));
}

/** Kata kerja bentuk sekarang yang seharusnya lampau dalam cerita, mis. ["go", "went"]. */
function kerjaSekarang(teks: string, p: DataPelatih): [string, string] | null {
  const kata = kataCerita(teks);
  for (const [i, k] of kata.entries()) {
    const lampau = Object.hasOwn(p.lampauTakBeraturan, k) ? p.lampauTakBeraturan[k] : undefined;
    if (lampau === undefined || (i > 0 && p.bolehDasar.includes(kata[i - 1]!))) continue;
    return [k, lampau];
  }
  return null;
}

/** Umpan balik singkat (bahasa Indonesia, markdown) untuk satu bagian cerita. */
export function umpanCerita(ucap: string, langkah: Pick<LangkahCerita, 'lampau'>, cocokContoh: boolean, p: DataPelatih): string {
  const hasil: string[] = [];
  const teks = ` ${kataCerita(ucap).join(' ')} `;
  const semua = p.penghubung.filter((k) => teks.includes(` ${k} `));
  // Utamakan kata sambung khas cerita; so/but/when/because baru disebut bila tidak ada yang lain.
  const khas = semua.filter((k) => !['so', 'but', 'when', 'because'].includes(k));
  const dipakai = (khas.length ? khas : semua).slice(0, 2);
  if (dipakai.length) hasil.push(pesan('cerita.sambung', { kata: dipakai.map((k) => `**${k}**`).join(` ${pesan('umum.dan')} `) }));
  if (langkah.lampau && !cocokContoh) {
    const kerja = kerjaSekarang(ucap, p);
    if (kerja) hasil.push(pesan('cerita.tipsKata', { kini: kerja[0], lampau: kerja[1] }));
    else if (!pakaiLampau(ucap, p)) hasil.push(pesan('cerita.tipsLampau'));
  }
  if (hasil.length === 0) hasil.push(pesan(kataCerita(ucap).length >= 12 ? 'cerita.panjang' : 'cerita.jelas'));
  return hasil.join(' ');
}

/** Mesin percakapan yang menuntun pelajar bercerita. */
export class StoryConversation implements MesinPercakapan {
  readonly jenis = 'bercerita';
  private posisi = 0;
  private percobaan = 0;
  private diceritakan: string[] = [];
  private terakhir: Giliran | null = null;

  constructor(private readonly cerita: CeritaInggris, private readonly bahan: { data: DataPanggilan; penilai: SpeechGrader }) {}

  mulai(): Giliran {
    this.posisi = 0;
    this.percobaan = 0;
    this.diceritakan = [];
    return this.tanya(0, this.cerita.pembuka);
  }

  balas(teks: string): Giliran {
    const { data, penilai } = this.bahan;
    const t = this.terakhir;
    if (mintaUlang(teks, data.mintaUlang) && t) {
      const u = data.bercerita.awalanUlang;
      if (t.hz.startsWith(u.hz.slice(0, 10))) return { ...t, koreksi: '' };
      return { ...t, koreksi: '', hz: `${u.hz} ${t.hz}`, id: `${u.id} ${t.id}` };
    }
    const langkah = this.cerita.langkah[this.posisi];
    if (!langkah) return this.penutup('');
    const p = data.pelatih;
    const minimal = this.posisi === this.cerita.langkah.length - 1 ? p.minKataUlang : p.minKata;
    const cocok = jawabanCocok(penilai, teks, langkah.contoh.hz) || jawabanCocok(penilai, teks, langkah.lain.hz);
    if (!cocok && !jawabanBebas(teks, minimal)) {
      this.percobaan++;
      if (this.percobaan < 2) {
        return this.tanya(this.posisi, data.bercerita.mintaLagi, pesan('cerita.kurang', { n: minimal, contoh: langkah.contoh.hz }));
      }
      // Dua kali terlalu singkat: lanjutkan saja, sambil tunjukkan contoh.
      return this.lanjut(langkah, pesan('cerita.lewati', { contoh: langkah.contoh.hz }));
    }
    this.diceritakan.push(beriTandaBaca(teks));
    return this.lanjut(langkah, umpanCerita(teks, langkah, cocok, p));
  }

  /** Pindah ke langkah berikutnya, atau menutup cerita. */
  private lanjut(langkah: LangkahCerita, catatan: string): Giliran {
    this.percobaan = 0;
    this.posisi++;
    return this.posisi < this.cerita.langkah.length ? this.tanya(this.posisi, langkah.tanggapan, catatan) : this.penutup(catatan);
  }

  /** Giliran pertanyaan ke-i, dengan tanggapan dan koreksi sebelumnya. */
  private tanya(i: number, sebelum: Kalimat, koreksi = ''): Giliran {
    const l = this.cerita.langkah[i]!;
    const g: Giliran = {
      hz: [sebelum.hz, l.tanya.hz].filter(Boolean).join(' '),
      py: '',
      id: [sebelum.id, l.tanya.id].filter(Boolean).join(' '),
      koreksi,
      tugas: l.petunjuk,
      saran: [l.contoh, l.lain],
      tamat: false,
      akhirBabak: false,
      rangkuman: [],
    };
    this.terakhir = g;
    return g;
  }

  /** Penutup cerita beserta rangkuman yang diceritakan pelajar. */
  private penutup(koreksi: string): Giliran {
    const g: Giliran = { ...this.cerita.penutup, koreksi, saran: [], tamat: true, akhirBabak: false, rangkuman: [...this.diceritakan] };
    this.terakhir = g;
    return g;
  }
}
