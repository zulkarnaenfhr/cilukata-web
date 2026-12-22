// Tes jawaban Video Call Mandarin yang diketik dalam pinyin: tabel terima/tolak, obrolan bebas, dan semua jawaban
// contoh dalam pinyin tanpa nada.
import { describe, expect, it } from 'vitest';
import { makeLearnerName, ORIGINAL_NAME, type LearnerName } from '@base/entity/learner-name.model';
import type { DialogLine } from '@base/entity/course.model';
import { tanpaNada } from '@base/entity/pinyin-table.model';
import type { Topik } from '@base/entity/panggilan.model';
import { materiNyata } from '@base/helper/testing/materi.testing';
import { ceritaNyata, panggilanNyata, pinyinNyata } from '@base/helper/testing/panggilan.testing';
import { barisBabak } from './cerita-panjang.service';
import { NaskahPercakapan } from './naskah-percakapan.service';
import { ObrolanBebas } from './obrolan-bebas.service';
import { topikDariKursus } from './panggilan.service';
import { jawabanPinyinCocok } from './pinyin-ketik.service';
import { SpeechGrader } from './speech-grader.service';

const data = panggilanNyata();
const tabel = pinyinNyata();
const penilai = new SpeechGrader(tabel);

/** Naskah satu baris pelajar; true bila ketikan diterima tanpa koreksi. */
function satuBaris(jawab: string, ketik: string, dibatasi = false, py = ''): boolean {
  const tanya = { speaker: 'X', hz: '你好！', py: '', id: '' };
  const topik: Topik = { id: 'uji', judul: '', keterangan: '', unitId: null, percakapan: [[tanya, { speaker: ORIGINAL_NAME.hz, hz: jawab, py, id: '' }, tanya]] };
  const m = new NaskahPercakapan({ tokoh: data.tokoh.mandarin[0]!, bahasa: 'mandarin', pelajar: ORIGINAL_NAME, data, tabel, dibatasi, topik });
  m.mulai();
  return m.balas(ketik).koreksi === '';
}

/** [sasaran, ketikan] yang harus diterima. */
const TERIMA: [string, string][] = [
  // Nada, spasi, huruf besar/kecil, dan tanda baca bebas; nada yang salah diterima.
  ['你好！', 'ni hao'], ['你好！', 'nǐ hǎo'], ['你好！', 'nihao'], ['你好！', 'NI HAO!'], ['你好！', 'Nǐhǎo'], ['你好！', 'nì hào'],
  // ü boleh ditulis v atau u.
  ['她是我女儿。', 'ta shi wo nü er'], ['她是我女儿。', 'ta shi wo nv er'], ['她是我女儿。', 'ta shi wo nuer'],
  ['我很好，谢谢。你呢？', 'wo hen hao xiexie ni ne'], ['我很好，谢谢。你呢？', 'wo hen hao'], ['我很好。', 'wo hen hao xie xie'],
  ['我很好。', 'hen hao'], ['我不忙。老师，您忙吗？', 'wo bu mang'], ['我喜欢狗。', 'wo hen xihuan gou'],
  ['我有一个哥哥。', 'wo you yi ge gege'], ['我有一个妹妹。', 'wo you yige meimei'], ['四十五块。', 'si shi wu kuai'],
  ['一共一百五十八块。', 'yi gong 158 kuai'], ['我会说一点儿汉语。', 'wo hui shuo yidianr hanyu'],
  // Data diri pelajar bebas.
  ['我叫安迪。', 'wo jiao an di'], ['我叫安迪。', 'wo jiao wang ming'], ['我叫安迪。', 'wo jiao Budi'], ['我叫安迪。', 'wo jiao Sinta'],
  ['我今年二十岁。', 'wo jin nian er shi sui'], ['我今年二十岁。', 'wo jin nian shi san sui'], ['我今年二十岁。', 'wo jinnian 13 sui'],
  ['我喜欢踢足球。', 'wo xi huan kan shu'], ['我住在印尼。', 'wo zhu zai yajiada'], ['我是印尼人。', 'wo shi zhong guo ren'],
];

/** [sasaran, ketikan] yang harus ditolak. */
const TOLAK: [string, string][] = [
  // Negasi.
  ['我很好。', 'wo bu hao'], ['我很好。', 'wo hen bu hao'], ['我喜欢狗。', 'wo bu xihuan gou'], ['我不忙。', 'wo hen mang'],
  ['我不忙。', 'wo mang'], ['我有一个哥哥。', 'wo mei you gege'], ['我有一个妹妹。', 'wo mei you meimei'], ['有时间。', 'mei you shi jian'],
  // Angka.
  ['我有一个哥哥。', 'wo you liang ge gege'], ['四十五块。', 'shi wu kuai'], ['我们就是那天认识的。时间过得真快，已经两年了。', 'women san shi na tian renshi de shijian guo de zhen kuai yijing liang nian le'],
  ['三块。', 'si kuai'], ['我要两斤香蕉。', 'wo yao san jin xiangjiao'],
  // Kata isi, urutan, potongan, dan bukan pinyin.
  ['我很好。', 'wo hen mang'], ['这是我爸爸。', 'zhe shi wo mama'], ['这是我的狗。', 'zhe shi wo de mao'], ['我喜欢狗。', 'gou xihuan wo'], ['我喜欢狗。', 'wo xihuan'],
  ['我是学生。', 'wo shi laoshi'], ['我不忙。老师，您忙吗？', 'nin mang ma'], ['我叫安迪。', 'wo xihuan an di'], ['我叫安迪。', 'wo bu jiao an di'],
  ['你好！', 'zai jian'], ['你好！', 'halo'], ['我很好。', 'i am fine'], ['你好！', 'n h'],
];

describe('naskah: ketikan pinyin', () => {
  it.each(TERIMA)('terima: %s <- %s', (jawab, ketik) => {
    expect(satuBaris(jawab, ketik)).toBe(true);
    // Sama di Mode Anak.
    expect(satuBaris(jawab, ketik, true)).toBe(true);
  });
  it.each(TOLAK)('tolak: %s <- %s', (jawab, ketik) => {
    expect(satuBaris(jawab, ketik)).toBe(false);
    expect(satuBaris(jawab, ketik, true)).toBe(false);
  });

  it('bacaan ganda mengikuti pinyin naskah', () => {
    expect(satuBaris('我会长大。', 'wo hui zhang da', false, 'Wǒ huì zhǎngdà.')).toBe(true);
  });

  it('koreksi tetap menunjukkan Hanzi dan pinyin', () => {
    const tanya = { speaker: 'X', hz: '你忙吗？', py: 'Nǐ máng ma?', id: '' };
    const topik: Topik = { id: 'uji', judul: '', keterangan: '', unitId: null, percakapan: [[tanya, { speaker: ORIGINAL_NAME.hz, hz: '我不忙。', py: 'Wǒ bù máng.', id: '' }, tanya]] };
    const m = new NaskahPercakapan({ tokoh: data.tokoh.mandarin[0]!, bahasa: 'mandarin', pelajar: ORIGINAL_NAME, data, tabel, dibatasi: true, topik });
    m.mulai();
    expect(m.balas('wo hen mang').koreksi).toContain('我不忙。 (Wǒ bù máng.)');
  });
});

/** Semua baris pelajar Mandarin: materi, obrolan bebas, dan lima cerita panjang. */
function barisPelajar(pelajar: LearnerName): DialogLine[] {
  const dialog = [...topikDariKursus(materiNyata('mandarin')).flatMap((t) => t.percakapan), data.skenario.mandarin.bebas];
  const semua = dialog.flatMap((d) => d.filter((l) => l.speaker === ORIGINAL_NAME.hz));
  for (const c of Object.values(ceritaNyata())) {
    c.babak.forEach((_, i) => semua.push(...barisBabak(c, i + 1, data.tokoh.mandarin[0]!, pelajar, data, tabel).filter((l) => l.speaker === 'pelajar')));
  }
  return semua;
}

/** Pinyin tanpa nada, huruf kecil, spasi antarkata dipertahankan. */
const polos = (py: string): string => py.split(/[^\p{L}\p{M}\p{N}]+/u).map(tanpaNada).filter(Boolean).join(' ');

describe('semua jawaban contoh Mandarin diterima dalam pinyin tanpa nada', () => {
  it.each<[string, LearnerName]>([
    ['nama asli', ORIGINAL_NAME],
    ['nama sendiri', makeLearnerName('Budi', '王小明', (h) => tabel.teks(h))],
  ])('%s', (_, pelajar) => {
    const semua = barisPelajar(pelajar);
    expect(semua.length).toBeGreaterThan(200);
    for (const bentuk of [polos, (py: string) => polos(py).replace(/ /g, ''), (py: string) => py]) {
      expect(semua.filter((l) => !jawabanPinyinCocok(penilai, tabel, bentuk(l.py!), l, pelajar)).map((l) => `${l.hz} | ${bentuk(l.py!)}`)).toEqual([]);
    }
  });
});

/** Obrolan bebas tanpa acakan: pertanyaan sesuai urutan data. */
function obrolan(): ObrolanBebas {
  return new ObrolanBebas({ tokoh: data.tokoh.mandarin[0]!, pelajar: ORIGINAL_NAME, data, tabel, kocok: (d) => [...d] });
}

describe('menyisipkan negasi ke jawaban contoh ditolak', () => {
  it('"bu" atau "mei you" di posisi mana pun', () => {
    const lolos = barisPelajar(ORIGINAL_NAME).flatMap((l) => {
      const kata = polos(l.py!).split(' ');
      return ['bu', 'mei you'].flatMap((n) => kata.map((_, i) => [...kata.slice(0, i), n, ...kata.slice(i)].join(' ')))
        .filter((teks) => jawabanPinyinCocok(penilai, tabel, teks, l, ORIGINAL_NAME))
        .map((teks) => `${l.hz} <- ${teks}`);
    });
    expect(lolos).toEqual([]);
  }, 60_000);
});

describe('obrolan bebas: ketikan pinyin', () => {
  const sama = (pinyin: string, hanzi: string): void => {
    const a = obrolan();
    const b = obrolan();
    a.mulai();
    b.mulai();
    expect(a.balas(pinyin)).toEqual(b.balas(hanzi));
  };

  it.each<[string, string]>([
    ['wo jiao andi', '我叫安迪'], ['Wǒ hěn lèi', '我很累'], ['wo bu tai lei', '我不太累'], ['wohenmang', '我很忙'],
    ['ni jiao shenme mingzi', '你叫什么名字'], ['wo hen hao, ni ne?', '我很好，你呢？'], ['zai jian', '再见'], ['bai bai', '拜拜'],
    ['wo bu xihuan', '我不喜欢'], ['zai shuo yi bian', '再说一遍'],
  ])('%s diperlakukan seperti %s', sama);

  it.each(['halo apa kabar', 'i am fine', 'saya suka kucing', 'aku mau makan', 'hello'])('%s bukan pinyin: diminta menjawab dalam bahasa Mandarin', (teks) => {
    const m = obrolan();
    m.mulai();
    expect(m.balas(teks).koreksi).toContain('bahasa Mandarin');
  });
});
