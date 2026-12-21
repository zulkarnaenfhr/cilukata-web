// Tes model dan pemuat materi, memakai materi nyata di public/data (dibaca lewat pengambil palsu, tanpa jaringan).
import fs from 'node:fs';
import path from 'node:path';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ALL_LANGUAGES, isAppLanguage, languageInfo } from '@base/entity/app-language.model';
import { allLessons, isGraded, isRecorded, type Course, type Exercise } from '@base/entity/course.model';
import { makeLearnerName } from '@base/entity/learner-name.model';
import { clearCourseCache, CourseLoadError, courseUrl, loadCourse, loadRawCourse, materiLengkap, parseCourse, prepareCourse, type DataFetcher } from './course.resolver';

// Vitest dijalankan dari folder proyek (lewat npm), jadi folder kerja = akar proyek.
const akar = process.cwd();

/** Pengambil palsu: membaca berkas di public/data dan menghitung berapa kali dipanggil. */
function pengambil(): { fetcher: DataFetcher; panggilan: string[] } {
  const panggilan: string[] = [];
  const fetcher: DataFetcher = async (url) => {
    panggilan.push(url);
    return JSON.parse(fs.readFileSync(path.join(akar, 'public', url.replace(/^\.\//, '')), 'utf8'));
  };
  return { fetcher, panggilan };
}

/** Semua soal sebuah kursus. */
const semuaSoal = (c: Course): Exercise[] => allLessons(c).flatMap((l) => l.exercises);

const budi = makeLearnerName('Budi', '布迪', (hz) => (hz === '布迪' ? 'bùdí' : hz));

beforeEach(() => clearCourseCache());

describe('AppLanguage', () => {
  it('keterangan tiap bahasa sesuai iOS', () => {
    expect(languageInfo('mandarin')).toMatchObject({ courseFile: 'course.json', voiceLanguage: 'zh-CN', readingLabel: 'Pinyin', keyPrefix: 'zh', isEnglish: false });
    expect(languageInfo('english')).toMatchObject({ courseFile: 'course_en.json', voiceLanguage: 'en-US', readingLabel: 'Cara baca', keyPrefix: 'en', isEnglish: true });
    expect(languageInfo('japanese')).toMatchObject({ courseFile: 'course_ja.json', voiceLanguage: 'ja-JP', keyPrefix: 'ja', isEnglish: false });
    expect(ALL_LANGUAGES).toEqual(['mandarin', 'english', 'japanese']);
  });

  it('isAppLanguage hanya menerima tiga nilai sah', () => {
    expect(isAppLanguage('mandarin')).toBe(true);
    expect(isAppLanguage('english')).toBe(true);
    expect(isAppLanguage('japanese')).toBe(true);
    for (const x of ['Mandarin', '', null, undefined, 3, {}]) expect(isAppLanguage(x)).toBe(false);
  });

  it('alamat berkas mengikuti bahasa', () => {
    expect(courseUrl('mandarin')).toMatch(/data\/course\.json$/);
    expect(courseUrl('english')).toMatch(/data\/course_en\.json$/);
  });
});

describe('model Exercise', () => {
  it('isGraded dan isRecorded: info dan dialog tidak dinilai, pasangkan dinilai tapi tidak dicatat', () => {
    const jenis = { info: [false, false], dialog: [false, false], match: [true, false], choice: [true, true], listen: [true, true], build: [true, true], speak: [true, true] } as const;
    for (const [type, [dinilai, dicatat]] of Object.entries(jenis)) {
      expect(isGraded({ type } as Exercise)).toBe(dinilai);
      expect(isRecorded({ type } as Exercise)).toBe(dicatat);
    }
  });
});

describe('muat kursus dua bahasa', () => {
  it('Mandarin: 6 bagian, 74 unit, 634 pelajaran, 6.907 soal, semua soal punya key zh', async () => {
    const c = await loadCourse('mandarin', {}, pengambil().fetcher);
    expect(c.title).toBe('Bahasa Mandarin dari Nol');
    expect(c.sections).toHaveLength(6);
    expect(c.sections.flatMap((s) => s.units)).toHaveLength(74);
    expect(allLessons(c)).toHaveLength(634);
    const soal = semuaSoal(c);
    expect(soal).toHaveLength(6907);
    expect(soal.every((e) => /^zh:[0-9a-f]{16}$/.test(e.key ?? ''))).toBe(true);
    expect(c.sections[0]!.id).toBe('s1');
    expect(c.sections[0]!.units[0]!.lessons[0]!.id).toBe('u1l1');
  });

  it('Inggris: 6 bagian, 50 unit, 423 pelajaran, 4.215 soal, bagian punya tingkat CEFR, key en', async () => {
    const c = await loadCourse('english', {}, pengambil().fetcher);
    expect(c.title).toBe('Bahasa Inggris dari Nol');
    expect(c.sections).toHaveLength(6);
    expect(c.sections.flatMap((s) => s.units)).toHaveLength(50);
    expect(allLessons(c)).toHaveLength(423);
    const soal = semuaSoal(c);
    expect(soal).toHaveLength(4215);
    expect(soal.every((e) => /^en:[0-9a-f]{16}$/.test(e.key ?? ''))).toBe(true);
    expect(c.sections[0]!.level).toBe('A1');
    expect(c.sections[0]!.id).toBe('en-s1');
  });

  it('id pelajaran bahasa Inggris berawalan "en-" dan id Mandarin tidak', async () => {
    const { fetcher } = pengambil();
    const zh = allLessons(await loadCourse('mandarin', {}, fetcher));
    const en = allLessons(await loadCourse('english', {}, fetcher));
    expect(en.every((l) => l.id.startsWith('en-'))).toBe(true);
    expect(zh.some((l) => l.id.startsWith('en-'))).toBe(false);
    expect(new Set([...zh, ...en].map((l) => l.id)).size).toBe(634 + 423);
  });

  it('materi asli hanya diambil sekali per bahasa (cache)', async () => {
    const { fetcher, panggilan } = pengambil();
    const a = await loadRawCourse('mandarin', fetcher);
    const b = await loadRawCourse('mandarin', fetcher);
    expect(b).toBe(a);
    await loadRawCourse('english', fetcher);
    expect(panggilan).toHaveLength(2);
  });

  it('berkas yang gagal diambil melempar galat dan tidak masuk cache', async () => {
    const gagal: DataFetcher = async () => {
      throw new CourseLoadError('jaringan putus');
    };
    await expect(loadRawCourse('mandarin', gagal)).rejects.toThrow('jaringan putus');
    const { fetcher, panggilan } = pengambil();
    await expect(loadRawCourse('mandarin', fetcher)).resolves.toBeTruthy();
    expect(panggilan).toHaveLength(1);
  });
});

describe('parseCourse menolak bentuk yang salah', () => {
  it('bukan objek, tanpa judul, tanpa bagian, dan tingkat bawah yang rusak', () => {
    const buruk: unknown[] = [
      null, 'teks', [], {}, { title: 'x' }, { title: 'x', sections: 'y' },
      { title: 'x', sections: [{ id: 's', units: 3 }] },
      { title: 'x', sections: [{ id: 's', units: [{ id: 'u' }] }] },
      { title: 'x', sections: [{ id: 's', units: [{ id: 'u', lessons: [{ id: 'l' }] }] }] },
    ];
    for (const b of buruk) expect(() => parseCourse(b)).toThrow(CourseLoadError);
  });

  it('kursus kecil yang benar diterima', () => {
    const kecil = { title: 't', sections: [{ id: 's', title: 'b', subtitle: '', units: [{ id: 'u', lessons: [{ id: 'l', exercises: [] }] }] }] };
    expect(parseCourse(kecil)).toBe(kecil);
  });

  it('loadRawCourse melempar galat bila berkas salah bentuk', async () => {
    await expect(loadRawCourse('mandarin', async () => ({ foo: 1 }))).rejects.toThrow('Materi tidak valid');
  });
});

describe('ganti nama pelajar', () => {
  it('Mandarin: 安迪 dan Āndí hilang, 布迪 muncul, jumlah materi sama, key tidak berubah', async () => {
    const { fetcher } = pengambil();
    const asli = await loadRawCourse('mandarin', fetcher);
    const ganti = await loadCourse('mandarin', { learner: budi }, fetcher);
    const teks = JSON.stringify(ganti);
    expect(teks).not.toContain('安迪');
    expect(teks.normalize('NFD')).not.toContain('Āndí'.normalize('NFD'));
    expect(teks).toContain('布迪');
    expect(teks).toContain('Bùdí');
    expect(allLessons(ganti)).toHaveLength(allLessons(asli).length);
    expect(semuaSoal(ganti).map((e) => e.key)).toEqual(semuaSoal(asli).map((e) => e.key));
    // Kata "Andi" utuh (183 kali di materi Mandarin) diganti Budi; kata lain seperti Andika dibiarkan.
    expect(teks.match(/(?<![\p{L}\p{N}_])Andi(?![\p{L}\p{N}_])/gu)).toBeNull();
    expect((teks.match(/Budi/g) ?? []).length).toBeGreaterThanOrEqual(183);
  });

  it('materi asli di cache tidak berubah oleh ganti nama', async () => {
    const { fetcher } = pengambil();
    const asli = await loadRawCourse('mandarin', fetcher);
    const sebelum = JSON.stringify(asli);
    await loadCourse('mandarin', { learner: budi }, fetcher);
    expect(JSON.stringify(asli)).toBe(sebelum);
    expect(sebelum).toContain('安迪');
  });

  it('nama asli mengembalikan materi yang sama (tanpa salinan)', async () => {
    const { fetcher } = pengambil();
    const asli = await loadRawCourse('mandarin', fetcher);
    expect(await loadCourse('mandarin', {}, fetcher)).toBe(asli);
  });

  it('nama pembicara dialog ikut diganti sesuai bahasa', async () => {
    const { fetcher } = pengambil();
    const zh = semuaSoal(await loadCourse('mandarin', { learner: budi }, fetcher)).filter((e) => e.type === 'dialog');
    const pembicaraZh = new Set(zh.flatMap((e) => e.lines!.map((b) => b.speaker)));
    expect(pembicaraZh.has('布迪')).toBe(true);
    expect(pembicaraZh.has('安迪')).toBe(false);
    const en = semuaSoal(await loadCourse('english', { learner: budi }, fetcher)).filter((e) => e.type === 'dialog');
    expect(en.length).toBe(64);
    const teksEn = JSON.stringify(en);
    expect(teksEn).not.toMatch(/(?<![\p{L}\p{N}_])Andi(?![\p{L}\p{N}_])/u);
  });

  it('nama dengan tanda kutip dan garis miring tidak merusak materi', async () => {
    const aneh = makeLearnerName('Sari "Dewi" \\ {x}$1', null);
    const c = await loadCourse('mandarin', { learner: aneh }, pengambil().fetcher);
    expect(allLessons(c)).toHaveLength(634);
    expect(JSON.parse(JSON.stringify(c))).toEqual(c);
    expect(JSON.stringify(c)).toContain('Sari \\"Dewi\\" \\\\ {x}$1');
  });
});

describe('urutan saringan lalu ganti nama', () => {
  it('saringan melihat materi asli (belum diganti nama), hasilnya baru diganti nama', async () => {
    const { fetcher } = pengambil();
    const asli = await loadRawCourse('english', fetcher);
    const saring = vi.fn((c: Course): Course => ({ ...c, sections: c.sections.slice(0, 1) }));
    // Pengguna bernama "Bir": bila saringan jalan sesudah ganti nama, kata pemicu bisa muncul dari nama.
    const hasil = prepareCourse(asli, { learner: makeLearnerName('Bir', null), filter: saring });
    expect(saring).toHaveBeenCalledTimes(1);
    expect(saring.mock.calls[0]![0]).toBe(asli);
    expect(JSON.stringify(saring.mock.calls[0]![0])).not.toContain('Bir');
    expect(hasil.sections).toHaveLength(1);
    expect(JSON.stringify(hasil)).toContain('Bir');
    expect(JSON.stringify(hasil)).not.toMatch(/(?<![\p{L}\p{N}_])Andi(?![\p{L}\p{N}_])/u);
  });

  it('tanpa saringan dan nama asli, prepareCourse mengembalikan objek yang sama', () => {
    const kecil = parseCourse({ title: 't', sections: [] });
    expect(prepareCourse(kecil)).toBe(kecil);
  });
});

describe('materi per tingkat', () => {
  const unit = (id: string) => ({ id, title: id, subtitle: '', color: '#000', lessons: [{ id: `${id}l1`, title: '', subtitle: '', icon: '', exercises: [] }] });
  const berkas: Record<string, unknown> = {
    'course_ja.json': {
      title: 'J', sections: [{ id: 'ja-s1', title: '', subtitle: '', units: [unit('ja-b1')] }],
      lanjutan: [{ berkas: 'course_ja_n4.json', versi: 'aaa' }, { berkas: 'course_ja_n3.json', versi: 'bbb' }],
    },
    'course_ja_n4.json': { title: 'J', sections: [{ id: 'ja-s5', title: '', subtitle: '', units: [unit('ja-b39')] }] },
    'course_ja_n3.json': { title: 'J', sections: [{ id: 'ja-s9', title: '', subtitle: '', units: [unit('ja-b67')] }] },
  };
  /** Pengambil yang membaca `berkas`; nama di `putus` gagal. */
  const ambil = (putus: string[] = []): { fetcher: DataFetcher; panggilan: string[] } => {
    const panggilan: string[] = [];
    return {
      panggilan,
      fetcher: async (url) => {
        panggilan.push(url.replace(/^.*data\//, ''));
        const nama = panggilan.at(-1)!.split('?')[0]!;
        if (putus.includes(nama)) throw new TypeError('Failed to fetch');
        return berkas[nama];
      },
    };
  };
  const idBagian = (c: Course): string[] => c.sections.map((s) => s.id);

  it('semua tingkat digabung berurutan, diambil dengan versinya, lalu diingat', async () => {
    const { fetcher, panggilan } = ambil();
    const c = await loadRawCourse('japanese', fetcher);
    expect(idBagian(c)).toEqual(['ja-s1', 'ja-s5', 'ja-s9']);
    expect(panggilan).toEqual(['course_ja.json', 'course_ja_n4.json?v=aaa', 'course_ja_n3.json?v=bbb']);
    expect(materiLengkap('japanese')).toBe(true);
    expect(await loadRawCourse('japanese', fetcher)).toBe(c);
    expect(panggilan).toHaveLength(3);
  });

  it('tingkat yang tidak bisa diambil (putus) dan sesudahnya dilewati, lalu dicoba lagi lain waktu', async () => {
    const c = await loadRawCourse('japanese', ambil(['course_ja_n4.json']).fetcher);
    expect(idBagian(c)).toEqual(['ja-s1']);
    expect(materiLengkap('japanese')).toBe(false);
    expect(idBagian(await loadRawCourse('japanese', ambil().fetcher))).toEqual(['ja-s1', 'ja-s5', 'ja-s9']);
    expect(materiLengkap('japanese')).toBe(true);
  });

  it('materi Jepang nyata: tiap berkas di daftar lanjutan ada dan id pelajaran tidak ganda', async () => {
    const { fetcher } = { fetcher: (async (url) => JSON.parse(fs.readFileSync(path.join(akar, 'public', url.replace(/^\.\//, '').split('?')[0]!), 'utf8'))) as DataFetcher };
    const c = await loadRawCourse('japanese', fetcher);
    expect(materiLengkap('japanese')).toBe(true);
    const id = allLessons(c).map((l) => l.id);
    expect(new Set(id).size).toBe(id.length);
  });
});
