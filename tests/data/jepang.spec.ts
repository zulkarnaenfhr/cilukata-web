// Tes pembangun dan pemeriksa materi bahasa Jepang (naskah konten/jepang menjadi public/data/course_ja.json).
import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import type { Course } from '@base/entity/course.model';
import { parseCourse } from '@resolver/course.resolver';
import { bacaNaskah, bangunKursus, pecahKursus, periksaJepang } from '../../tools/bangun-jepang.mjs';
import { salinMateri, DAFTAR_BERKAS } from '../../tools/salin-materi.mjs';

const CONTOH = `
# komentar
@bagian ja-s1 | Bagian 1 · Coba | かな | Untuk tes | N5
@unit ja-b1 | ひらがな | Coba unit
@panduan Cara baca
Baris pertama.
Baris kedua.
@huruf Vokal
あ い う え お
@kata Kata pertama
学生[がくせい] | pelajar
いえ | rumah
あお | biru | 青
こんにちは | selamat siang
@kalimat Kalimat
私[わたし] は 学生[がくせい] です 。 | Saya pelajar.
これ は いえ です 。 | Ini rumah.
> Catatan partikel は.
? これ ＿ いえ です 。 Isi titik-titik | これ ＿ いえ です 。 | は | を | へ
@dialog Salam | Bertemu
Yumi: こんにちは 。 アンディ さん 。 | Selamat siang, Andi.
Andi: こんにちは 。 ゆみ さん 。 | Selamat siang, Yumi.
`;

const kursus = (): Course => bangunKursus([{ nama: '01.txt', teks: CONTOH }]) as Course;
const pelajaran = () => kursus().sections[0]!.units[0]!.lessons;

describe('bangunKursus', () => {
  it('menyusun bagian, unit, panduan, dan pelajaran berurutan dengan id tetap', () => {
    const c = parseCourse(kursus());
    const [bagian] = c.sections;
    expect([bagian!.id, bagian!.level, bagian!.units[0]!.id, bagian!.units[0]!.title, bagian!.units[0]!.zh]).toEqual(['ja-s1', 'N5', 'ja-b1', 'Unit 1', 'ひらがな']);
    expect(bagian!.units[0]!.guide).toEqual([{ title: 'Cara baca', body: 'Baris pertama.\nBaris kedua.', examples: [] }]);
    expect(pelajaran().map((l) => l.id)).toEqual(['ja-b1l1', 'ja-b1l2', 'ja-b1l3', 'ja-b1l4']);
  });

  it('bacaan: kana dan romaji; kanji memakai "kana · romaji"', () => {
    const contoh = pelajaran()[1]!.exercises[0]!;
    expect(contoh.title).toBe('Kata baru');
    expect(contoh.examples![0]).toEqual({ hz: '学生', py: 'がくせい · gakusei', id: 'pelajar' });
    expect(contoh.examples![3]).toEqual({ hz: 'こんにちは', py: 'konnichiwa', id: 'selamat siang' });
    const baris = pelajaran()[3]!.exercises[0]!;
    expect(baris.type).toBe('dialog');
    expect(baris.lines![0]).toMatchObject({ speaker: 'Yumi', hz: 'こんにちは。アンディさん。', py: 'konnichiwa Andi san' });
  });

  it('pelajaran huruf, kata, kalimat, dan dialog memuat jenis soalnya', () => {
    const jenis = pelajaran().map((l) => new Set(l.exercises.map((e) => e.type)));
    expect([...jenis[0]!].sort()).toEqual(['choice', 'info', 'listen', 'match', 'write']);
    expect([...jenis[1]!].sort()).toEqual(['choice', 'info', 'listen', 'match', 'speak', 'write']);
    expect([...jenis[2]!].sort()).toEqual(['build', 'choice', 'info', 'listen', 'speak']);
    expect([...jenis[3]!].sort()).toEqual(['build', 'choice', 'dialog', 'listen', 'speak']);
    const susun = pelajaran()[2]!.exercises.find((e) => e.type === 'build')!;
    expect(susun.question).toBe('Saya pelajar.');
    expect(susun.answer).toEqual(['私', 'は', '学生', 'です']);
    const bicara = pelajaran()[1]!.exercises.find((e) => e.type === 'speak')!;
    expect(bicara.accept!.length).toBeGreaterThan(0);
  });

  it('soal buatan sendiri (?) menjadi pilihan dengan jawaban pertama benar', () => {
    const soal = pelajaran()[2]!.exercises.find((e) => e.type === 'choice' && e.options![0] === 'は')!;
    expect(soal.options).toEqual(['は', 'を', 'へ']);
    expect(soal.question).toBe('これ＿いえです。');
    expect(soal.audio).toBeUndefined();
  });

  it('hasilnya sama setiap kali dibangun dan lolos pemeriksa', () => {
    expect(JSON.stringify(kursus())).toBe(JSON.stringify(kursus()));
    expect(periksaJepang(kursus()).galat).toEqual([]);
    expect(periksaJepang(kursus()).hitung).toMatchObject({ bagian: 1, unit: 1, pelajaran: 4, kata: 4 });
  });

  it('ん sebelum kata berawal vokal atau y tidak dianggap salah romaji', () => {
    const teks = `${CONTOH}@kalimat Sapaan\nおかあさん 、 おはよう 。 | Bu, selamat pagi.\nほん や ペン 。 | Buku atau pena.\n`;
    expect(periksaJepang(bangunKursus([{ nama: '01.txt', teks }]) as Course).galat).toEqual([]);
  });

  it('kanji berbacaan は di dalam kalimat diromajikan "ha", bukan partikel "wa"', () => {
    const teks = `${CONTOH}@kalimat Gigi\n歯[は] が 痛[いた]い です 。 | Gigi saya sakit.\n私[わたし] は 歯[は] を みがきます 。 | Saya menyikat gigi.\n`;
    const c = bangunKursus([{ nama: '01.txt', teks }]) as Course;
    const contoh = c.sections[0]!.units[0]!.lessons.at(-1)!.exercises[0]!.examples!;
    expect(contoh.map((x) => x.py)).toEqual(['は が いたい です · ha ga itai desu', 'わたし は は を みがきます · watashi wa ha o migakimasu']);
    expect(periksaJepang(c).galat).toEqual([]);
  });

  it('tanda ~ menyatukan kata menjadi satu ubin susun, romaji tetap per kata', () => {
    const teks = `${CONTOH}@kalimat Letak\n本[ほん]~は~机[つくえ]~の 上[うえ] に あります 。 | Buku ada di atas meja.\n`;
    const c = bangunKursus([{ nama: '01.txt', teks }]) as Course;
    const l = c.sections[0]!.units[0]!.lessons.at(-1)!;
    expect(l.exercises[0]!.examples![0]).toMatchObject({ hz: '本は机の上にあります。', py: 'ほん は つくえ の うえ に あります · hon wa tsukue no ue ni arimasu' });
    const susun = l.exercises.find((e) => e.type === 'build')!;
    expect(susun.answer).toEqual(['本は机の', '上', 'に', 'あります']);
    for (const d of susun.distractors!) expect(['本', '机', 'の', '本は机の']).not.toContain(d);
    expect(periksaJepang(c).galat).toEqual([]);
  });

  it('pengecoh ubin tidak menawarkan partikel yang bisa saling menggantikan', () => {
    const teks = `@bagian ja-s1 | B | か | s\n@unit ja-b1 | u | s\n@kalimat K
弟[おとうと] が います 。 | Saya punya adik.
これ は 本[ほん] です 。 | Ini buku.
学校[がっこう] へ 行[い]きます 。 | Pergi ke sekolah.
うち に います 。 | Ada di rumah.
そうです ね 。 | Betul, ya.
そうです よ 。 | Betul, lho.
`;
    const soal = (bangunKursus([{ nama: '01.txt', teks }]) as Course).sections[0]!.units[0]!.lessons[0]!.exercises.filter((e) => e.type === 'build');
    for (const s of soal) {
      for (const p of ['ね', 'よ']) if (!s.answer!.includes(p)) expect(s.distractors, s.question).not.toContain(p);
      for (const [a, b] of [['は', 'が'], ['が', 'は'], ['へ', 'に'], ['に', 'へ'], ['に', 'と'], ['に', 'で'], ['に', 'から'], ['の', 'が'], ['から', 'ので'], ['だ', 'です']]) {
        if (s.answer!.includes(a!)) expect(s.distractors, s.question).not.toContain(b);
      }
    }
  });

  it('pengecoh ubin tidak menawarkan padanan N3 (ほど/くらい, ように/ために, らしい/みたい, を/が pada bentuk mampu)', () => {
    const teks = `@bagian ja-s1 | B | か | s\n@unit ja-b1 | u | s\n@kalimat K
泣[な]きたい ほど うれしい です 。 | Senang sampai ingin menangis.
死[し]ぬ くらい 寒[さむ]い 。 | Dingin sekali.
勝[か]つ ために 走[はし]ります 。 | Lari demi menang.
勝[か]てる ように 走[はし]ります 。 | Lari agar bisa menang.
雨[あめ] らしい です 。 | Katanya hujan.
雨[あめ] みたい です 。 | Sepertinya hujan.
雨[あめ] の ようです 。 | Seperti hujan.
本[ほん] が 読[よ]めます 。 | Bisa membaca buku.
字[じ] を 書[か]きます 。 | Menulis huruf.
食[た]べた ばかり です 。 | Baru makan.
帰[かえ]った ところ です 。 | Baru pulang.
来[く]る はず が ありません 。 | Tidak mungkin datang.
勝[か]てる わけ が ありません 。 | Mustahil menang.
`;
    const soal = (bangunKursus([{ nama: '01.txt', teks }]) as Course).sections[0]!.units[0]!.lessons[0]!.exercises.filter((e) => e.type === 'build');
    const rancu = [['ほど', 'くらい'], ['くらい', 'ほど'], ['ために', 'ように'], ['ように', 'ために'], ['らしい', 'みたい'], ['みたい', 'らしい'], ['みたい', 'ようです'], ['ようです', 'みたい'], ['が', 'を'], ['ばかり', 'ところ'], ['ところ', 'ばかり'], ['はず', 'わけ'], ['わけ', 'はず']];
    for (const s of soal) {
      for (const [a, b] of rancu) if (s.answer!.includes(a!)) expect(s.distractors, s.question).not.toContain(b);
    }
  });

  it('pengecoh ubin tidak menawarkan padanan gabungan partikel (について/に関して, さえ/も, など/なんか, によって/で)', () => {
    // Tiap pasangan dalam satu pelajaran sendiri supaya kolam pengecohnya pasti memuat padanannya.
    const rancu = [['について', 'に関して'], ['によると', 'によれば'], ['とともに', 'につれて'], ['など', 'なんか'], ['さえ', 'も'], ['さえ', 'でも'],
      ['こそ', 'は'], ['によって', 'で'], ['に対して', 'に'], ['にとって', 'には'], ['だけでなく', 'ばかりでなく'], ['とおりに', 'ように']];
    for (const [a, b] of rancu) {
      for (const [ada, lain] of [[a!, b!], [b!, a!]]) {
        const baca = (x: string) => x.replace('対', '対[たい]').replace('関', '関[かん]');
        const teks = `@bagian ja-s1 | B | か | s\n@unit ja-b1 | u | s\n@kalimat K\nねこ ${baca(ada!)} いぬ です 。 | Satu.\nとり ${baca(lain!)} うま です 。 | Dua.\n`;
        const soal = (bangunKursus([{ nama: '01.txt', teks }]) as Course).sections[0]!.units[0]!.lessons[0]!.exercises.filter((e) => e.type === 'build');
        expect(soal[0]!.answer).toContain(ada);
        expect(soal[0]!.distractors, `${ada}/${lain}`).not.toContain(lain);
      }
    }
  });

  it('pengecoh ubin tidak menawarkan padanan N2 (ものの/が, からには/以上は, つつも/ながら, ばかりに/せいで)', () => {
    const rancu = [['際', '時'], ['最中', '途中'], ['上で', 'あとで'], ['以上は', 'からには'], ['上に', 'ばかりか'], ['ばかりか', 'だけでなく'],
      ['はもちろん', 'だけでなく'], ['ことから', 'ので'], ['ことから', 'ため'], ['ばかりに', 'せいで'], ['ばかりに', 'ために'], ['だけあって', 'だけに'],
      ['基づいて', '沿って'], ['基づいて', '応じて'], ['沿って', '応じて'], ['応じて', 'よって'], ['次第で', 'によって'], ['ものの', 'が'],
      ['ものの', 'けれど'], ['ものの', 'のに'], ['にもかかわらず', 'のに'], ['にもかかわらず', 'ものの'], ['つつも', 'ながら'], ['つつも', 'ながらも'],
      ['ながらも', 'ながら'], ['ながらも', 'ものの'],
      ['しか', 'ほか'], ['っぽい', 'らしい'], ['がち', '気味'], ['だらけ', 'ばかり'], ['ものです', 'ことです'], ['問わず', 'かかわらず'],
      ['どころか', 'ばかりか'], ['先立って', 'あたって'], ['末に', 'あとで'], ['末に', '上で'], ['おそれ', '可能性'], ['がたい', 'にくい']];
    const baca = (x: string) => x.replace(/際|最中|途中|上|以上|基|沿|応|次第|時|気味|問|先立|末|可能性/g, (k) => `${k}[か]`);
    for (const [a, b] of rancu) {
      for (const [ada, lain] of [[a!, b!], [b!, a!]]) {
        const teks = `@bagian ja-s1 | B | か | s\n@unit ja-b1 | u | s\n@kalimat K\nねこ ${baca(ada!)} いぬ です 。 | Satu.\nとり ${baca(lain!)} うま です 。 | Dua.\n`;
        const soal = (bangunKursus([{ nama: '01.txt', teks }]) as Course).sections[0]!.units[0]!.lessons[0]!.exercises.filter((e) => e.type === 'build');
        expect(soal[0]!.answer).toContain(ada);
        expect(soal[0]!.distractors, `${ada}/${lain}`).not.toContain(lain);
      }
    }
  });

  it('pengecoh ubin tidak menawarkan padanan N1 (否や/早いか, まみれ/だらけ, ゆえに/ために)', () => {
    const rancu = [['否や', '早いか'], ['そばから', 'とたん'], ['皮切り', 'はじめ'], ['まみれ', 'だらけ'], ['ずくめ', 'だらけ'], ['べく', 'ために'], ['ゆえに', 'ために'], ['とあって', 'ので']];
    const baca = (x: string) => x.replace(/否|早|皮切/g, (k) => `${k}[か]`);
    for (const [a, b] of rancu) {
      for (const [ada, lain] of [[a!, b!], [b!, a!]]) {
        const teks = `@bagian ja-s1 | B | か | s\n@unit ja-b1 | u | s\n@kalimat K\nねこ ${baca(ada!)} いぬ です 。 | Satu.\nとり ${baca(lain!)} うま です 。 | Dua.\n`;
        const soal = (bangunKursus([{ nama: '01.txt', teks }]) as Course).sections[0]!.units[0]!.lessons[0]!.exercises.filter((e) => e.type === 'build');
        expect(soal[0]!.answer).toContain(ada);
        expect(soal[0]!.distractors, `${ada}/${lain}`).not.toContain(lain);
      }
    }
  });

  it.each([
    ['kanji tanpa bacaan', '@kata K\n学生 | pelajar', /kanji tanpa bacaan/],
    ['baris kata tanpa arti', '@kata K\nいえ', /arti/],
    ['huruf bukan kana', '@huruf H\nあ x', /kana/],
    ['direktif tidak dikenal', '@apa x', /tidak dikenal/],
    ['pilihan soal ? bukan teks Jepang', '@kata K\nいえ | rumah\n? Apa artinya? | | rumah | pintu', /berbahasa Jepang/],
    ['dialog tanpa pembicara', '@dialog D | J\nこんにちは | halo', /pembicara/],
  ])('menolak %s dengan nama berkas dan baris', (_nama, isi, pola) => {
    const teks = `@bagian ja-s1 | B | か | s\n@unit ja-b1 | u | s\n${isi}\n`;
    expect(() => bangunKursus([{ nama: 'x.txt', teks }])).toThrow(pola);
    expect(() => bangunKursus([{ nama: 'x.txt', teks }])).toThrow(/x\.txt:\d+/);
  });
});

describe('periksaJepang menangkap materi yang salah', () => {
  /** Salinan kursus yang boleh dirusak. */
  const rusak = (ubah: (l: ReturnType<typeof pelajaran>) => void): string[] => {
    const c = kursus();
    ubah(c.sections[0]!.units[0]!.lessons);
    return periksaJepang(c).galat;
  };

  it('opsi ganda, dua jawaban benar, id ganda, dan romaji tidak cocok', () => {
    expect(rusak((l) => { const e = l[0]!.exercises.find((x) => x.type === 'choice')!; e.options = [e.options![0]!, e.options![0]!]; })).not.toEqual([]);
    expect(rusak((l) => { l[1]!.id = l[0]!.id; }).join()).toContain('id pelajaran ganda');
    expect(rusak((l) => { l[1]!.exercises[0]!.examples![1]!.py = 'ia'; }).join()).toContain('romaji');
    // Dua opsi yang sama-sama arti kata yang ditanyakan.
    expect(rusak((l) => {
      l[1]!.exercises[0]!.examples!.push({ hz: '学生', py: 'がくせい · gakusei', id: 'murid' });
      l[1]!.exercises.find((x) => x.question === '学生' && x.options![0] === 'pelajar')!.options = ['pelajar', 'murid'];
    }).join()).toContain('lebih dari satu jawaban benar');
  });
});

describe('pecahKursus', () => {
  const lanjut = '@bagian ja-s2 | B2 | か | s | N4\n@unit ja-b2 | u | Unit dua\n@kata K\nやま | gunung\nかわ | sungai\n';
  const dua = (isi = lanjut): Course => bangunKursus([{ nama: '01.txt', teks: CONTOH }, { nama: '02.txt', teks: isi }]) as Course;

  it('Dasar dan N5 di course_ja.json yang mendaftar berkas tingkat lanjut beserta versinya', () => {
    const berkas = pecahKursus(dua());
    expect(berkas.map((b) => b.nama)).toEqual(['course_ja.json', 'course_ja_n4.json']);
    const [awal, n4] = berkas.map((b) => JSON.parse(b.isi) as Course);
    expect(awal!.sections.map((s) => s.id)).toEqual(['ja-s1']);
    expect(n4!.sections.map((s) => s.id)).toEqual(['ja-s2']);
    expect(n4!.sections[0]!.units[0]!.title).toBe('Unit 2');
    expect(awal!.lanjutan).toEqual([{ berkas: 'course_ja_n4.json', versi: expect.stringMatching(/^[0-9a-f]{12}$/) }]);
  });

  it('versi berubah bila isi tingkat lanjut berubah, dan bagian awal tidak ikut berubah', () => {
    const a = JSON.parse(pecahKursus(dua())[0]!.isi) as Course;
    const b = JSON.parse(pecahKursus(dua(lanjut.replace('sungai', 'kali')))[0]!.isi) as Course;
    expect(a.lanjutan![0]!.versi).not.toBe(b.lanjutan![0]!.versi);
    expect(a.sections).toEqual(b.sections);
  });

  it('tanpa tingkat lanjut hanya satu berkas, tanpa daftar lanjutan', () => {
    const berkas = pecahKursus(kursus());
    expect(berkas.map((b) => b.nama)).toEqual(['course_ja.json']);
    expect(JSON.parse(berkas[0]!.isi)).not.toHaveProperty('lanjutan');
  });
});

describe('materi Jepang di proyek', () => {
  it('berkas di public/data sama dengan hasil bangun naskah dan lolos pemeriksa', () => {
    const folder = path.join(process.cwd(), 'public/data');
    const dibangun = bangunKursus(bacaNaskah(process.cwd()));
    const berkas = pecahKursus(dibangun);
    expect(fs.readdirSync(folder).filter((f) => f.startsWith('course_ja')).sort()).toEqual(berkas.map((b) => b.nama).sort());
    for (const b of berkas) expect(fs.readFileSync(path.join(folder, b.nama), 'utf8') === b.isi, b.nama).toBe(true);
    const hasil = periksaJepang(dibangun);
    expect(hasil.galat).toEqual([]);
    expect(hasil.hitung.unit).toBeGreaterThanOrEqual(3);
    // Membangun ulang seluruh materi butuh lebih dari batas bawaan 5 detik saat semua tes berjalan bersamaan.
  }, 30_000);

  it('salin-materi tidak menulis berkas Jepang', () => {
    expect(typeof salinMateri).toBe('function');
    expect(DAFTAR_BERKAS.filter((b) => /_ja|jepang/.test(b.ke))).toEqual([]);
  });
});
