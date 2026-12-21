// Tes penilai ucapan: aturan kecil dengan tabel mini, lalu perbandingan dengan SpeechGrader.swift asli.
import { describe, expect, it } from 'vitest';
import { PinyinTable } from '@base/entity/pinyin-table.model';
import { tabelPinyinNyata } from '@base/helper/testing/materi.testing';
import { SpeechGrader, ejaAngka, kataInggris, longgarInggris, longgarPinyin, punyaHanzi } from './speech-grader.service';
import acuan from '@tests/data/acuan-ucapan.json';

/** Tabel kecil untuk tes aturan: dua bunyi mirip dan satu homofon. */
const kecil = new PinyinTable({ zài: '在再', zhī: '知', zī: '资', wǒ: '我', shì: '是事', tā: '他她', yī: '一', èr: '二', sān: '三', nǐ: '你', hǎo: '好', mǎ: '马', zāng: '脏', zàng: '葬' });
const penilai = new SpeechGrader(kecil);

describe('suku kata', () => {
  it('Hanzi menjadi pinyin tanpa nada; huruf Latin dan tanda baca diabaikan', () => {
    expect(penilai.syllables('你好！ ok')).toEqual(['ni', 'hao']);
  });
  it('angka di dalam kalimat Hanzi diubah ke Hanzi dulu; angka tanpa Hanzi dianggap kata Inggris (sama dengan iOS)', () => {
    expect(penilai.syllables('我是1')).toEqual(['wo', 'shi', 'yi']);
    expect(penilai.syllables('1 2 3')).toEqual(['one', 'two', 'three']);
  });
  it('aksara tak dikenal dipakai apa adanya; teks kosong atau tanda baca saja tidak punya suku kata', () => {
    expect(penilai.syllables('龘')).toEqual(['龘']);
    expect(penilai.syllables('')).toEqual([]);
    expect(penilai.syllables('！？')).toEqual([]);
  });
  it('teks tanpa Hanzi dianggap Inggris: kata huruf kecil', () => {
    expect(penilai.syllables('Hello, World')).toEqual(['hello', 'world']);
  });
});

describe('kata Inggris', () => {
  it('singkatan diurai', () => {
    expect(kataInggris("I'm OK")).toEqual(['i', 'am', 'okay']);
    expect(kataInggris("Won't you? Let's go, I’ve come")).toEqual(['will', 'not', 'you', 'let', 'us', 'go', 'i', 'have', 'come']);
    expect(kataInggris("He can't, she cannot")).toEqual(['he', 'can', 'not', 'she', 'can', 'not']);
  });
  it('angka dieja, koma ribuan dibuang, angka sejuta ke atas dibiarkan', () => {
    expect(kataInggris('I have 21 books')).toEqual(['i', 'have', 'twenty', 'one', 'books']);
    expect(kataInggris('1,250')).toEqual(['one', 'thousand', 'two', 'hundred', 'fifty']);
    expect(kataInggris('1000000')).toEqual(['1000000']);
  });
  it('ejaAngka', () => {
    expect(ejaAngka(0)).toEqual(['zero']);
    expect(ejaAngka(100)).toEqual(['one', 'hundred']);
    expect(ejaAngka(101)).toEqual(['one', 'hundred', 'one']);
    expect(ejaAngka(20000)).toEqual(['twenty', 'thousand']);
    expect(ejaAngka(999999).join(' ')).toBe('nine hundred ninety nine thousand nine hundred ninety nine');
  });
  it('bentuk longgar membuang akhiran -s, -es, -ed, -d', () => {
    expect(longgarInggris('walks')).toBe('walk');
    expect(longgarInggris('walked')).toBe('walk');
    expect(longgarInggris('studies')).toBe('stud');
    expect(longgarInggris('bus')).toBe('bus');
    expect(longgarInggris('as')).toBe('as');
  });
});

describe('bunyi longgar pinyin', () => {
  it('zh, ch, sh, -ng, ü, v disamakan', () => {
    expect(longgarPinyin('zhong')).toBe('zon');
    expect(longgarPinyin('chi')).toBe('ci');
    expect(longgarPinyin('shan')).toBe('san');
    expect(longgarPinyin('lü')).toBe('lu');
    expect(longgarPinyin('nv')).toBe('nu');
  });
});

describe('skor dan lulus', () => {
  it('homofon dan angka dihitung benar', () => {
    expect(penilai.score('再', '在')).toBe(1);
    expect(penilai.score('她', '他')).toBe(1);
    expect(penilai.score('我是1', '我是一')).toBe(1);
  });
  it('bunyi mirip bernilai 0,85 per suku kata', () => {
    expect(penilai.score('资', '知')).toBe(0.85); // z dan zh disamakan
    expect(penilai.score('脏', '葬')).toBe(1); // nada beda, bunyi sama
    expect(penilai.score('知', '在')).toBe(0);
  });
  it('urutan tidak wajib; suku kata dipakai sekali', () => {
    expect(penilai.score('好你', '你好')).toBe(1);
    expect(penilai.score('你', '你你')).toBe(0.5);
  });
  it('target kosong: 0 bila diucapkan kosong, 1 bila ada isinya', () => {
    expect(penilai.score('', '')).toBe(0);
    expect(penilai.score('你', '')).toBe(1);
    expect(penilai.score('', '你好')).toBe(0);
  });
  it('ambang: kalimat pendek 0,5, kalimat panjang 0,6', () => {
    expect(penilai.passes(0.5, '你好')).toBe(true);
    expect(penilai.passes(0.49, '你好')).toBe(false);
    const panjang = '我是你好他她';
    expect(penilai.passes(0.5, panjang)).toBe(false);
    expect(penilai.passes(0.6, panjang)).toBe(true);
  });
  it('judge memakai transkripsi terbaik dari beberapa kemungkinan', () => {
    expect(penilai.judge(['马', '你好'], '你好')).toBe(true);
    expect(penilai.judge(['马'], '你好')).toBe(false);
    expect(penilai.judge([], '你好')).toBe(false);
  });
  it('kursus Inggris dinilai per kata dengan akhiran longgar', () => {
    expect(penilai.score('he walks to school', 'He walked to school')).toBe(1 - 0.15 / 4);
    expect(penilai.judge(['i am ok'], "I'm OK")).toBe(true);
    expect(penilai.judge(['banana'], 'I like apples')).toBe(false);
  });
});

describe('transkripsi terbaik', () => {
  it('memilih yang paling cocok; bila seri, yang pertama; tanpa target memberi yang pertama', () => {
    expect(penilai.best(['马', '你好', '你'], ['你好'])).toBe('你好');
    expect(penilai.best(['你好', '你好'], ['你好'])).toBe('你好');
    expect(penilai.best(['马', '他'], [])).toBe('马');
    expect(penilai.best([], ['你好'])).toBeUndefined();
  });
});

describe('punyaHanzi', () => {
  it('mengenali Hanzi umum dan menolak teks Latin', () => {
    expect(punyaHanzi('hi 你')).toBe(true);
    expect(punyaHanzi('hello')).toBe(false);
  });
});

describe('dibandingkan dengan SpeechGrader.swift asli (tabel pinyin nyata)', () => {
  const nyata = new SpeechGrader(tabelPinyinNyata());
  const kasus = acuan.kasus as unknown as [string, string, number, boolean, number?][];

  it('ada ribuan pasangan acuan (Mandarin dan Inggris)', () => {
    expect(kasus.length).toBeGreaterThan(4000);
  });

  it('skor dan keputusan lulus identik untuk semua pasangan yang tidak memuat aksara berbacaan lain', () => {
    const beda: string[] = [];
    let dibandingkan = 0;
    for (const [said, expected, skor, lulus, lain] of kasus) {
      if (lain) continue;
      dibandingkan++;
      const s = nyata.score(said, expected);
      if (s !== skor || nyata.passes(s, expected) !== lulus) beda.push(`${said} | ${expected}: ${s} vs ${skor}`);
    }
    expect(beda.slice(0, 10)).toEqual([]);
    expect(dibandingkan).toBeGreaterThan(4000);
  });

  it('pasangan yang dilewati karena aksara langka (bacaan pertama beda dari Apple) kurang dari 3 persen', () => {
    const lewat = kasus.filter((k) => k[4]).length;
    expect(lewat / kasus.length).toBeLessThan(0.03);
  });
});
