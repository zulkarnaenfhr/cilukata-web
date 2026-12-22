// Ngobrol bebas tanpa AI (Mandarin): tokoh bertanya, menerima jawaban apa pun, menanggapi lewat kata kunci,
// dan menjawab pertanyaan balik. Padanan `OfflineChatEngine` di iOS; semua kalimatnya ditulis tangan di iOS
// dan disalin lewat `panggilan.json`.
import { applyLearnerName, type LearnerName } from '@base/entity/learner-name.model';
import type { DataObrolan, DataPanggilan, Giliran, Kalimat, MesinPercakapan, PertanyaanObrolan, Tokoh } from '@base/entity/panggilan.model';
import type { PinyinTable } from '@base/entity/pinyin-table.model';
import { pesan } from '@base/helper/message/id.message';
import { adaHanzi } from '@base/helper/util/teks.util';
import { hanziDariPinyin, kamusKetik, type KamusKetik } from './pinyin-ketik.service';
import { mintaUlang, sepertiTanya } from './teks-panggilan.service';

/** Banyaknya pertanyaan sesudah perkenalan dalam satu obrolan. */
const PERTANYAAN_LAIN = 7;

/** Tanggapan berdasarkan isi jawaban (urutan penting: yang lebih khusus dulu). */
export function reaksiObrolan(data: DataObrolan, teks: string): Kalimat | undefined {
  return data.aturanReaksi.find((a) => a.kata.some((k) => teks.includes(k)))?.baris;
}

/** Menjawab pertanyaan balik pelajar memakai data diri tokoh. */
export function jawabanObrolan(data: DataObrolan, teks: string, fakta: Record<string, Kalimat>): Kalimat | undefined {
  const aturan = data.aturanJawaban.find((a) => a.kata.some((k) => teks.includes(k)));
  return aturan?.milik ? fakta[aturan.milik] : aturan?.baris;
}

/** Kata yang dikenali saat pelajar mengetik pinyin: kata kunci obrolan dulu, lalu kata di kalimat obrolan. */
function kamusObrolan(data: DataPanggilan, pelajar: LearnerName, tabel: PinyinTable): KamusKetik {
  const o = data.obrolan;
  const kunci = [...o.aturanJawaban.flatMap((a) => a.kata), ...o.aturanReaksi.flatMap((a) => a.kata), ...data.mintaUlang.zh, '再见', '拜拜', '你呢', '名字'];
  const kalimat = [
    o.salam, o.pamit, ...o.pertanyaan.flatMap((q) => [...q.balasan, q.tanya, q.reaksi]),
    ...Object.values(o.fakta).flatMap((f) => Object.values(f)), ...data.skenario.mandarin.bebas,
  ].map((l) => ({ hz: applyLearnerName(pelajar, l.hz), py: applyLearnerName(pelajar, l.py ?? '') }));
  return kamusKetik([...kunci.map((hz) => ({ hz })), ...kalimat], tabel);
}

/** Obrolan bebas berpola. */
export class ObrolanBebas implements MesinPercakapan {
  readonly jenis = 'obrolan';
  private readonly data: DataObrolan;
  private readonly fakta: Record<string, Kalimat>;
  private readonly antrean: PertanyaanObrolan[];
  private sekarang: PertanyaanObrolan | null = null;
  private terakhir: Giliran | null = null;
  private readonly kamus: KamusKetik;

  /** Memilih pertanyaan: perkenalan dulu, lalu tujuh lainnya diacak. */
  constructor(private readonly bahan: { tokoh: Tokoh; pelajar: LearnerName; data: DataPanggilan; tabel: PinyinTable; kocok: <T>(d: readonly T[]) => T[] }) {
    this.data = bahan.data.obrolan;
    this.fakta = this.data.fakta[bahan.tokoh.id] ?? this.data.fakta.wangming!;
    const [pertama, ...sisa] = this.data.pertanyaan;
    this.antrean = [pertama!, ...bahan.kocok(sisa).slice(0, PERTANYAAN_LAIN)];
    this.kamus = kamusObrolan(bahan.data, bahan.pelajar, bahan.tabel);
  }

  mulai(): Giliran {
    return this.berikut([this.data.salam]);
  }

  balas(ketikan: string): Giliran {
    // Ketikan pinyin diubah ke Hanzi supaya kata kunci dan pertanyaannya dikenali.
    const teks = adaHanzi(ketikan) || mintaUlang(ketikan, this.bahan.data.mintaUlang)
      ? ketikan : hanziDariPinyin(ketikan, this.kamus, this.bahan.tabel) ?? ketikan;
    const t = this.terakhir;
    if (mintaUlang(teks, this.bahan.data.mintaUlang) && t) {
      const u = this.data.awalanUlang;
      if (t.hz.startsWith(u.hz.slice(0, 3))) return { ...t, koreksi: '' };
      return { ...t, koreksi: '', hz: u.hz + t.hz, py: `${u.py} ${t.py}`, id: `${u.id} ${t.id}` };
    }
    if (!adaHanzi(teks)) return { ...(t ?? this.berikut([])), koreksi: pesan('panggilan.koreksi.bukanHanzi') };
    if (teks.includes('再见') || teks.includes('拜拜')) return this.pamit([]);

    // Pertanyaan balik yang dikenal dijawab dulu. "你呢" = jawab pertanyaan yang baru saja diajukan.
    const dijawab = jawabanObrolan(this.data, teks, this.fakta);
    const tanyaBalik = teks.includes('你呢');
    const tanya = sepertiTanya(teks);
    const pernyataan = teks.includes('我') || teks.includes('没有') || !tanya;
    const awalan: Kalimat[] = [];
    const q = this.sekarang;
    if (q && pernyataan) awalan.push(reaksiObrolan(this.data, teks) ?? q.reaksi);
    if (tanyaBalik && q) awalan.push(this.fakta[q.milik]!);
    else if (dijawab) awalan.push(dijawab);
    else if (tanya && !pernyataan) awalan.push(this.data.tidakTahu);
    // Pelajar hanya bertanya (belum menjawab): tanya lagi hal yang sama.
    return !pernyataan && q ? this.giliran(awalan, q) : this.berikut(awalan);
  }

  /** Pertanyaan berikutnya, atau pamit bila habis. */
  private berikut(awalan: Kalimat[]): Giliran {
    const q = this.antrean.shift();
    if (!q) return this.pamit(awalan);
    this.sekarang = q;
    return this.giliran(awalan, q);
  }

  /** Menggabungkan beberapa kalimat jadi satu giliran. */
  private gabung(baris: Kalimat[]): Kalimat {
    return { hz: baris.map((l) => l.hz).join(''), py: baris.map((l) => l.py).join(' '), id: baris.map((l) => l.id).join(' ') };
  }

  /** Giliran berisi tanggapan lalu pertanyaan. */
  private giliran(awalan: Kalimat[], q: PertanyaanObrolan): Giliran {
    const ganti = (s: string) => applyLearnerName(this.bahan.pelajar, s);
    const g: Giliran = {
      ...this.gabung([...awalan, q.tanya]),
      koreksi: '',
      saran: q.balasan.map((r) => ({ hz: ganti(r.hz), py: ganti(r.py), id: ganti(r.id) })),
      tamat: false,
      akhirBabak: false,
      rangkuman: [],
    };
    this.terakhir = g;
    return g;
  }

  /** Giliran perpisahan. */
  private pamit(awalan: Kalimat[]): Giliran {
    return { ...this.gabung([...awalan, this.data.pamit]), koreksi: '', saran: [], tamat: true, akhirBabak: false, rangkuman: [] };
  }
}
