// Tes penilaian jawaban Video Call: tabel terima/tolak, data diri yang bebas di naskah, dan semua jawaban contoh.
import { describe, expect, it } from 'vitest';
import type { AppLanguage } from '@base/entity/app-language.model';
import { ORIGINAL_NAME, type LearnerName } from '@base/entity/learner-name.model';
import type { Giliran, Topik } from '@base/entity/panggilan.model';
import { bacaanJepang, tulisanJepang } from '@base/helper/util/furigana.util';
import { berkasMateri, materiNyata } from '@base/helper/testing/materi.testing';
import { ceritaNyata, panggilanNyata, pinyinNyata } from '@base/helper/testing/panggilan.testing';
import { barisBabak } from './cerita-panjang.service';
import { cocokJepang } from './japanese-grader.service';
import { jawabanCocok } from './kecocokan-jawaban.service';
import { kumpulkanUcapan } from './recognition.service';
import { NaskahPercakapan } from './naskah-percakapan.service';
import { topikDariKursus } from './panggilan.service';
import { SpeechGrader } from './speech-grader.service';

const data = panggilanNyata();
const tabel = pinyinNyata();
const penilai = new SpeechGrader(tabel);

/** [sasaran, ucapan] yang harus diterima. */
const TERIMA: [string, string][] = [
  // Sama, tanpa tanda baca, homofon, dan partikel.
  ['我很好', '我很好'], ['我很好。', '我好'], ['他是学生。', '她是学生'], ['再见！', '在见'], ['你好吗？', '你好'],
  ['好的！', '好'], ['我很好，谢谢！你呢？', '我很好谢谢'], ['我很好。', '我很好谢谢'], ['这是我爸爸。', '这是我的爸爸啊'],
  ['我喜欢狗。', '我很喜欢狗'], ['我很好', '很好'], ['我不忙。', '不忙'], ['我很好', '我很好啊谢谢你'],
  ["It's quarter past nine.", 'its quarter past 9'],
  // Angka ditulis digit.
  ['我今年二十岁。', '我今年20岁'], ['我要两斤香蕉。', '我要2斤香蕉'], ['一共一百五十八块。', '一共158块'],
  ['我的电话是一三九一二三四五六七八。', '我的电话是13912345678'], ['我每天早上六点半起床。', '我每天早上6:30起床'],
  ['苹果二十一，香蕉十一，一共三十二块。', '苹果21香蕉11一共32块'], ['三百八。', '380'],
  // Sebagian kalimat yang berdiri sendiri.
  ['对，这是我爸爸，这是我妈妈。', '这是我爸爸'], ['没关系！我也是学生。', '我是学生'], ['早上好！我不是老师。', '早上好'],
  // Inggris.
  ['I am fine.', "I'm fine"], ['Yes, a little.', 'yes a little'], ['I have two sisters.', 'I have 2 sisters'],
  ["It's on your right, next to the bank.", 'it is on your right next to bank'],
  ['My number is 0812 345 6789.', 'my number is oh eight one two three four five six seven eight nine'],
  ["It's oh-eight-one-two, three-four-five, six-seven-eight-nine.", "it's 0812-345-6789"],
  ["I'm flying on the twentieth.", "I'm flying on the 20th"],
  ['The total is about forty thousand dollars.', 'the total is about $40,000'],
  ['P-R-A-T-A-M-A.', 'PRATAMA'], ["It's andi dot pratama at mail dot com.", "it's andi.pratama@mail.com"],
  ['I usually get up at five thirty.', 'I usually get up at 5:30'],
  ["I'm from Indonesia. And you?", 'I am from Indonesia'],
  // Klausa sopan santun di sasaran boleh dilewati.
  ['我很好，谢谢！你呢？', '我很好你呢'], ['我很好，谢谢你。你呢？', '我很好你呢'], ['I am fine, thank you. And you?', 'I am fine, and you?'],
  ['好的，再见！', '再见'], ['好的，再见！', '好的再见'],
  // Ketikan Inggris tanpa apostrof.
  ["I'm from Indonesia.", 'im from indonesia'], ["Let's go.", 'lets go'], ["No, I don't.", 'no i dont'],
  ["I can't swim.", 'i cant swim'], ["What's your name?", 'whats your name'], ["It isn't mine.", 'it isnt mine'], ['Thank you. I am fine. And you?', 'I am fine and you'],
];

/** [sasaran, ucapan] yang harus ditolak. */
const TOLAK: [string, string][] = [
  // Negasi.
  ['我很好', '我不好'], ['我喜欢狗', '我不喜欢狗'], ['我不忙。', '我很忙'], ['I am fine', 'I am not fine'],
  ["No, I can't.", 'yes I can'], ['有时间。', '没有时间'],
  // Angka.
  ['我今年二十岁', '我今年三十岁'], ['我今年二十二岁。', '我今年30岁'], ['我有一个哥哥。', '我有两个哥哥'], ['四十五块。', '十五块'],
  ['It takes about forty minutes.', 'it takes about fourteen minutes'], ['Three dollars.', 'two dollars'],
  // Kata isi.
  ['我很好', '我很忙'], ['我很好', '我好忙'], ['我叫安迪', '我叫王明'], ['我喜欢狗', '我喜欢猫'], ['我是学生。', '我是老师'],
  ['我在北京语言大学学中文。', '我在北京语言大学学英文'], ['I like dogs.', 'I like cats'], ['I am a student.', 'I am a teacher'],
  // Urutan, potongan, dan jawaban lain.
  ['我喜欢狗', '狗喜欢我'], ['我喜欢狗', '我喜欢'], ['我不忙。老师，您忙吗？', '您忙吗'], ['我很好，谢谢！', '再见'],
  ['我叫安迪。', '我想买苹果'], ['好的。', '你好'], ['Yes, a little.', 'goodbye'],
];

describe('tabel terima dan tolak (Mandarin dan Inggris)', () => {
  it.each(TERIMA)('terima: %s <- %s', (harap, ucap) => {
    expect(jawabanCocok(penilai, ucap, harap)).toBe(true);
  });
  it.each(TOLAK)('tolak: %s <- %s', (harap, ucap) => {
    expect(jawabanCocok(penilai, ucap, harap)).toBe(false);
  });
});

describe('tabel terima dan tolak (Jepang)', () => {
  it.each([
    ['私[わたし]は学生[がくせい]です。', '私は学生です'], ['私[わたし]は学生[がくせい]です。', 'わたしはがくせいです'],
    ['私[わたし]は学生[がくせい]です。', 'watashi wa gakusei desu'], ['わたしは学生[がくせい]です。', '私は学生です'],
    ['はい、学生[がくせい]です。', '学生ですよ'], ['コーヒーを飲[の]みます。', 'コーヒー飲みます'],
    ['三時[さんじ]に終[お]わります。', '3時に終わります'], ['十二歳[じゅうにさい]です。', '12歳です'],
    ['はじめまして。わたしはアンディです。', 'はじめまして、アンディです'], ['はじめまして。わたしはアンディです。', 'アンディです'],
    ['はじめまして。わたしはアンディです。', '私はアンディです'], ['わたしは学生[がくせい]です。', '学生です'],
    ['十二歳[じゅうにさい]です。', '十二才です'], ['十二歳[じゅうにさい]です。', '12才です'],
  ])('terima: %s <- %s', (harap, ucap) => {
    expect(cocokJepang(ucap, harap)).toBe(true);
  });
  it.each([
    ['私[わたし]は学生[がくせい]です。', '私は先生です'], ['私[わたし]は学生[がくせい]です。', '学生じゃないです'],
    ['学生[がくせい]です。', '学生じゃないです'], ['コーヒーを飲[の]みます。', 'コーヒーを飲みません'],
    ['三時[さんじ]に終[お]わります。', '四時に終わります'], ['サッカーが好[す]きです。', 'サッカーが好きじゃないです'],
    ['はい、百円[ひゃくえん]です。', 'はい、千円です'], ['はい、います。', 'いいえ、いません'],
    ['はじめまして。わたしはアンディです。', 'はじめまして'], ['はじめまして。わたしはアンディです。', '学生です'],
    ['十二歳[じゅうにさい]です。', '十三才です'], ['わたしは学生[がくせい]です。', '先生です'],
  ])('tolak: %s <- %s', (harap, ucap) => {
    expect(cocokJepang(ucap, harap)).toBe(false);
  });
});

/** Naskah satu baris pelajar: tokoh mengucapkan `tanya`, pelajar diharapkan menjawab `jawab`. */
function satuBaris(bahasa: AppLanguage, tanya: string, jawab: string, pelajar: LearnerName = ORIGINAL_NAME): (teks: string) => boolean {
  const saya = bahasa === 'mandarin' ? pelajar.hz : pelajar.id;
  const topik: Topik = {
    id: 'uji', judul: '', keterangan: '', unitId: null,
    percakapan: [[{ speaker: 'X', hz: tanya, py: '', id: '' }, { speaker: saya, hz: jawab, py: '', id: '' }, { speaker: 'X', hz: tanya, py: '', id: '' }]],
  };
  return (teks) => {
    const m = new NaskahPercakapan({ tokoh: data.tokoh[bahasa][0]!, bahasa, pelajar, data, tabel, dibatasi: false, topik });
    m.mulai();
    return m.balas(teks).koreksi === '';
  };
}

describe('naskah: data diri pelajar bebas diisi', () => {
  it.each<[AppLanguage, string, string, string]>([
    ['mandarin', '你叫什么名字？', '我叫安迪。认识你很高兴！', '我叫王明认识你很高兴'],
    ['mandarin', '你叫什么名字？', '我叫安迪。', '我叫辛塔'],
    ['mandarin', '你几岁？', '我今年二十岁。', '我今年13岁'],
    ['mandarin', '你是哪国人？', '我是印度尼西亚人。你呢？', '我是美国人'],
    ['mandarin', '你住在哪儿？', '我住在印尼。', '我住在雅加达'],
    ['mandarin', '你有什么爱好？', '我喜欢踢足球，也喜欢听音乐。', '我喜欢看书也喜欢画画儿'],
    ['mandarin', '请介绍一下你自己。', '我叫安迪，是印尼人，今年二十二岁。', '我叫王明是中国人今年十二岁'],
    ['english', "What's your name?", 'Hi! My name is Andi.', 'hi my name is Sinta'],
    ['english', 'Where are you from?', "I'm from Indonesia.", "I'm from Japan"],
    ['english', 'What do you like doing?', 'I like listening to music.', 'I like playing football'],
    ['japanese', 'はじめまして。', 'はじめまして。わたしはアンディです。', 'はじめまして私はシンタです'],
    ['japanese', '何歳[なんさい]ですか？', '十二歳[じゅうにさい]です。', '13歳です'],
    ['japanese', 'どこの国[くに]の人[ひと]ですか？', 'わたしはインドネシア人[じん]です。', '私は日本人です'],
    ['japanese', '趣味[しゅみ]は何[なん]ですか？', 'サッカーが好[す]きです。', '音楽が好きです'],
    ['japanese', 'はじめまして。', 'はじめまして。わたしはアンディです。', 'シンタです'],
    ['japanese', 'はじめまして。', 'はじめまして。わたしはアンディです。', 'はじめまして、ブディです'],
    ['japanese', '何歳[なんさい]ですか？', '十二歳[じゅうにさい]です。', 'わたしはじゅうさんさいです'],
    // Data diri dalam romaji (ketikan).
    ['japanese', '何歳[なんさい]ですか？', '十二歳[じゅうにさい]です。', 'juusan sai desu'],
    ['japanese', '何歳[なんさい]ですか？', '十二歳[じゅうにさい]です。', '13 sai desu'],
    ['japanese', '何歳[なんさい]ですか？', '十二歳[じゅうにさい]です。', 'Watashi wa jū-san-sai desu.'],
    ['japanese', '何歳[なんさい]ですか？', '十二歳[じゅうにさい]です。', 'jussai desu'],
    ['japanese', 'はじめまして。', 'はじめまして。わたしはアンディです。', 'watashi wa budi desu'],
    ['japanese', 'はじめまして。', 'はじめまして。わたしはアンディです。', 'budi desu'],
    ['japanese', 'はじめまして。', 'はじめまして。わたしはアンディです。', 'Hajimemashite, watashiwa Budi Santoso desu.'],
    ['mandarin', '你是哪国人？', '我是印度尼西亚人。你呢？', '我是泗水人'],
    ['mandarin', '你住在哪儿？', '我住在印尼。', '我住在万隆'],
    ['mandarin', '你叫什么名字？', '我叫安迪。', '我叫Budi'],
    ['english', "What's your name?", "I'm Andi.", "I'm Sinta"],
    ['english', "What's your name?", "I'm Andi.", "I'm Budi Santoso"],
    ['english', "What's your name?", "I'm Andi.", 'im budi'],
    ['english', 'Where are you from?', "I'm Indonesian.", "I'm Japanese"],
    ['english', 'Where do you live?', 'I live in Jakarta.', 'I live in Bandung'],
    ['english', 'Where are you from?', "I'm from Indonesia.", "I'm from New Zealand"],
  ])('%s: %s -> %s menerima %s', (bahasa, tanya, jawab, ucap) => {
    expect(satuBaris(bahasa, tanya, jawab)(ucap)).toBe(true);
  });

  it.each<[AppLanguage, string, string, string]>([
    ['mandarin', '你叫什么名字？', '我叫安迪。', '我不叫安迪'],
    ['mandarin', '你叫什么名字？', '我叫安迪。', '我喜欢王明'],
    ['mandarin', '你几岁？', '我今年二十岁。', '我今年二十块'],
    ['mandarin', '你有什么爱好？', '我喜欢踢足球。', '我不喜欢踢足球'],
    ['mandarin', '你忙吗？', '我很好。', '我很忙'],
    ['english', 'How are you?', "I'm fine.", "I'm tired"],
    ['english', 'What do you like doing?', 'I like listening to music.', "I don't like music"],
    ['japanese', 'あなたは学生[がくせい]ですか？', 'わたしは学生[がくせい]です。', '私は先生です'],
    ['japanese', '趣味[しゅみ]は何[なん]ですか？', 'サッカーが好[す]きです。', 'サッカーが嫌いです'],
    // Kalimat lain sama sekali tidak boleh lolos lewat slot data diri.
    ['japanese', 'どこの国[くに]の人[ひと]ですか？', 'わたしはインドネシア人[じん]です。', '家族は四人です'],
    ['japanese', 'どこの国[くに]の人[ひと]ですか？', 'わたしはインドネシア人[じん]です。', 'わたしの家族は四人です'],
    ['japanese', 'はじめまして。', 'はじめまして。わたしはアンディです。', 'わたしは学生です'],
    ['japanese', 'はじめまして。', 'はじめまして。わたしはアンディです。', '私はインドネシア人です'],
    ['japanese', 'はじめまして。', 'はじめまして。わたしはアンディです。', '私はインドネシアです'],
    ['japanese', '何歳[なんさい]ですか？', '十二歳[じゅうにさい]です。', '何歳ですか'],
    ['japanese', '趣味[しゅみ]は何[なん]ですか？', 'サッカーが好[す]きです。', '何が好きですか'],
    ['japanese', '何歳[なんさい]ですか？', '十二歳[じゅうにさい]です。', 'nan sai desu ka'],
    ['japanese', '何歳[なんさい]ですか？', '十二歳[じゅうにさい]です。', '13 en desu'],
    ['japanese', '何歳[なんさい]ですか？', '十二歳[じゅうにさい]です。', 'juusan sai desu ka'],
    ['japanese', 'はじめまして。', 'はじめまして。わたしはアンディです。', 'watashi wa gakusei desu'],
    ['japanese', 'はじめまして。', 'はじめまして。わたしはアンディです。', 'gakusee desu'],
    ['japanese', 'はじめまして。', 'はじめまして。わたしはアンディです。', 'watashi wa indoneshiajin desu'],
    ['japanese', 'はじめまして。', 'はじめまして。わたしはアンディです。', 'juusan sai desu'],
    ['japanese', 'はじめまして。', 'はじめまして。わたしはアンディです。', 'sou desu ne'],
    ['japanese', 'はじめまして。', 'はじめまして。わたしはアンディです。', 'suki janai desu'],
    ['japanese', 'はじめまして。', 'はじめまして。わたしはアンディです。', 'kore wa hon desu'],
    ['japanese', 'はじめまして。', 'はじめまして。わたしはアンディです。', 'watashi wa budi desu ka'],
    ['mandarin', '你叫什么名字？', '我叫安迪。', '我叫什么名字'],
    ['mandarin', '你叫什么名字？', '你好！我叫安迪。', '你好，我叫什么名字'],
    ['mandarin', '你叫什么名字？', '我叫安迪。', 'wo jiao shenme mingzi'],
    ['mandarin', '你几岁？', '我也二十二岁。', '你的小侄子几岁？'],
    ['mandarin', '你是哪国人？', '我是印度尼西亚人。你呢？', '他是中国人，是北京人。'],
    ['mandarin', '你是哪国人？', '我是印度尼西亚人。', '我是好人'],
    ['mandarin', '你有什么爱好？', '我喜欢踢足球。', '我喜欢什么'],
    ['english', 'Where are you from?', "I'm Indonesian.", 'I am a student'],
    ['english', 'Where are you from?', "I'm Indonesian.", "I'm a university student. I study engineering."],
    ['english', 'This is Laura.', "Nice to meet you, Laura. I'm Andi. How do you know the host?", "Yes, I'm looking for a jacket."],
    ['english', 'This is Emma.', "Hi, Emma. I'm Andi. Nice to meet you.", "I'm from Indonesia. And you?"],
    ['english', 'This is Emma.', "Hi, Emma. I'm Andi. Nice to meet you.", "I'm fine, thank you. And you?"],
    ['english', "What's your name?", "I'm Andi.", 'I am tired'],
    ['english', "What's your name?", "I'm Andi.", "I'm a dentist"],
    ['english', 'Where are you from?', "I'm from Indonesia.", "I'm from my office"],
  ])('%s: %s -> %s menolak %s', (bahasa, tanya, jawab, ucap) => {
    expect(satuBaris(bahasa, tanya, jawab)(ucap)).toBe(false);
  });
});

describe('naskah Jepang: kosakata materi N5 bukan nama', () => {
  it('"<kata> desu" tidak lolos lewat slot nama', () => {
    const kata = new Set<string>();
    const jelajah = (o: unknown): void => {
      if (!o || typeof o !== 'object') return;
      const py = (o as { py?: unknown }).py;
      if (typeof py === 'string') for (const k of py.toLowerCase().split(/[^a-zāīūēō']+/)) if (k) kata.add(k);
      Object.values(o).forEach(jelajah);
    };
    jelajah(berkasMateri('course_ja.json'));
    expect(kata.size).toBeGreaterThan(700);
    const hz = 'はじめまして。わたしはアンディです。';
    // Hanya yang lolos karena slot nama: tanpa data pelajar pun sudah mirip kalimatnya ("kyandii desu") tidak dihitung.
    const lolos = [...kata].flatMap((k) => [`${k} desu`, `watashi wa ${k} desu`])
      .filter((u) => cocokJepang(u, hz, ORIGINAL_NAME) && !cocokJepang(u, hz));
    expect(lolos).toEqual([]);
  });
});

/** Semua kalimat pelajar di data percakapan satu bahasa (unit materi, obrolan bebas, topik Jepang, dan cerita). */
function jawabanContoh(bahasa: AppLanguage): string[] {
  const topik = bahasa === 'japanese' ? data.topikJepang : topikDariKursus(materiNyata(bahasa));
  const dialog = [...topik.flatMap((t) => t.percakapan), data.skenario[bahasa].bebas];
  const semua = dialog.flatMap((d) => d.map((l) => l.hz));
  if (bahasa === 'mandarin') {
    for (const c of Object.values(ceritaNyata())) {
      c.babak.forEach((_, i) => semua.push(...barisBabak(c, i + 1, data.tokoh.mandarin[0]!, ORIGINAL_NAME, data, tabel).map((l) => l.hz)));
    }
  }
  return [...new Set(semua)];
}

/** Seperti tulisan pengenal suara: tanpa tanda baca. */
const tanpaTanda = (t: string): string => t.replace(/[，。！？、；：“”…—,.!?;:"()（）-]+/gu, ' ').replace(/\s+/g, ' ').trim();

describe('semua jawaban contoh tetap diterima', () => {
  it.each<AppLanguage>(['mandarin', 'english'])('%s', (bahasa) => {
    const semua = jawabanContoh(bahasa);
    expect(semua.length).toBeGreaterThan(200);
    const tanpa = (t: string) => (bahasa === 'mandarin' ? tanpaTanda(t).replace(/ /g, '') : tanpaTanda(t));
    expect(semua.filter((h) => !jawabanCocok(penilai, h, h))).toEqual([]);
    expect(semua.filter((h) => !jawabanCocok(penilai, tanpa(h), h))).toEqual([]);
  });

  it('japanese: tulisan dan bacaan kana', () => {
    const semua = jawabanContoh('japanese');
    expect(semua.length).toBeGreaterThan(20);
    expect(semua.filter((h) => !cocokJepang(tulisanJepang(h), h))).toEqual([]);
    expect(semua.filter((h) => !cocokJepang(tanpaTanda(bacaanJepang(h)), h))).toEqual([]);
  });

  it('pembersih gagap tidak mengubah jawaban contoh mana pun', () => {
    const semua = (['mandarin', 'english', 'japanese'] as const).flatMap(jawabanContoh).map((h) => h.trim());
    expect(semua.filter((h) => kumpulkanUcapan([[{ transcript: h }]])[0] !== h)).toEqual([]);
  });

  it('setiap topik bisa dimainkan sampai habis tanpa koreksi', () => {
    for (const bahasa of ['mandarin', 'english', 'japanese'] as const) {
      const topik = bahasa === 'japanese' ? data.topikJepang : topikDariKursus(materiNyata(bahasa));
      for (const t of topik) {
        const m = new NaskahPercakapan({ tokoh: data.tokoh[bahasa][0]!, bahasa, pelajar: ORIGINAL_NAME, data, tabel, dibatasi: false, topik: t });
        let g: Giliran = m.mulai();
        for (let n = 0; !g.tamat && n < 40 && g.saran[0]; n++) {
          g = m.balas(tanpaTanda(tulisanJepang(g.saran[0].hz)));
          expect(g.koreksi, t.id).toBe('');
        }
      }
    }
  });
});
