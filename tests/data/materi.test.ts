// Tes isi materi (public/data) dan alat penyalin/pemeriksanya (tools/).
// Materi asli tidak diedit di proyek ini, jadi tes ini menjaga supaya salinan tetap utuh dan benar.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { kunciSoal, tambahKunci } from '../../tools/kunci-soal.mjs';
import { JUMLAH_HARAP, periksaKursus, periksaMateri, periksaSoal, wavValid } from '../../tools/periksa-materi.mjs';
import { DAFTAR_BERKAS, salinMateri, sha256 } from '../../tools/salin-materi.mjs';

// Vitest dijalankan dari folder proyek (lewat npm), jadi folder kerja = akar proyek.
const akar = process.cwd();
const SUMBER_IOS = '/Users/zulkarnaenfhr/Belajar/Mandarin';

/** Membaca JSON dari folder proyek. */
const bacaJson = (p: string) => JSON.parse(fs.readFileSync(path.join(akar, p), 'utf8'));

/** Menyalin objek JSON secara dalam supaya tes boleh mengubahnya. */
const salin = <T>(x: T): T => JSON.parse(JSON.stringify(x));

describe('periksa-materi pada materi yang disalin', () => {
  it('semua pemeriksaan lulus tanpa galat', () => {
    const { galat } = periksaMateri(akar);
    expect(galat).toEqual([]);
  });

  it('jumlah bagian, unit, pelajaran, dan soal sesuai aplikasi iOS', () => {
    const zh = periksaKursus('course.json', bacaJson('public/data/course.json'));
    const en = periksaKursus('course_en.json', bacaJson('public/data/course_en.json'));
    expect(zh.hitung).toEqual({ bagian: 6, unit: 74, pelajaran: 634, soal: 6907 });
    expect(en.hitung).toEqual({ bagian: 6, unit: 50, pelajaran: 423, soal: 4215 });
  });

  it('ASAL.json mencatat commit, tanggal, dan 10 berkas dengan hash', () => {
    const asal = bacaJson('public/data/ASAL.json');
    expect(asal.commit).toMatch(/^[0-9a-f]{40}$/);
    expect(asal.tanggal).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(asal.berkas).toHaveLength(DAFTAR_BERKAS.length);
    for (const b of asal.berkas) expect(b.sha256).toMatch(/^[0-9a-f]{64}$/);
    // Jalur sumber tidak boleh memuat folder pribadi (hanya jalur di dalam repo iOS).
    for (const b of asal.berkas) expect(path.isAbsolute(b.dari)).toBe(false);
  });

  it('semua soal punya key berformat benar dan jenis soal yang dikenal', () => {
    for (const [nama, awalan] of [['course.json', 'zh'], ['course_en.json', 'en']] as const) {
      const course = bacaJson(`public/data/${nama}`);
      const jenis = new Set<string>();
      for (const s of course.sections) for (const u of s.units) for (const l of u.lessons) for (const e of l.exercises) {
        expect(e.key).toMatch(new RegExp(`^${awalan}:[0-9a-f]{16}$`));
        jenis.add(e.type);
      }
      expect([...jenis].sort()).toEqual(['build', 'choice', 'dialog', 'info', 'listen', 'match', 'speak']);
    }
  });

  it('materi Mandarin masih memuat tokoh Andi (nama asli) yang kelak diganti pemuat', () => {
    const teks = fs.readFileSync(path.join(akar, 'public/data/course.json'), 'utf8');
    expect(teks).toContain('安迪');
    expect(teks).toContain('Āndí');
  });
});

describe('rumus key soal', () => {
  // Fixture berisi 22 soal nyata beserta key hasil hitung kode Swift (Exercise.contentKey) di Mac.
  const fixture = bacaJson('tests/data/kunci-swift.json') as { bahasa: 'zh' | 'en'; soal: object; keySwift: string }[];

  it('sama persis dengan hasil kode Swift untuk soal dari semua jenis', () => {
    expect(fixture.length).toBeGreaterThanOrEqual(20);
    for (const f of fixture) expect(kunciSoal(f.soal, f.bahasa)).toBe(f.keySwift);
  });

  it('awalan bahasa membedakan key, dan isi yang sama menghasilkan key sama', () => {
    const soal = { type: 'choice', prompt: 'p', question: 'q', options: ['a', 'b'] };
    expect(kunciSoal(soal, 'zh')).toMatch(/^zh:/);
    expect(kunciSoal(soal, 'en')).toMatch(/^en:/);
    expect(kunciSoal(soal, 'zh').slice(3)).toBe(kunciSoal(salin(soal), 'en').slice(3));
  });

  it('key tidak terpengaruh kolom di luar rumus (penjelasan, opsi kedua)', () => {
    const a = { type: 'choice', prompt: 'p', question: 'q', options: ['a', 'b'] };
    const b = { ...a, explanation: 'x', options: ['a', 'z'] };
    expect(kunciSoal(b, 'zh')).toBe(kunciSoal(a, 'zh'));
  });

  it('jawaban susunan memakai pemisah sehingga ["ab","c"] beda dari ["a","bc"]', () => {
    const x = { type: 'build', answer: ['ab', 'c'] };
    const y = { type: 'build', answer: ['a', 'bc'] };
    expect(kunciSoal(x, 'zh')).not.toBe(kunciSoal(y, 'zh'));
  });

  it('tambahKunci mengisi semua soal dan mengembalikan jumlahnya', () => {
    const course = { sections: [{ units: [{ lessons: [{ exercises: [{ type: 'info' }, { type: 'speak', question: 'x' }] }] }] }] };
    expect(tambahKunci(course, 'en')).toBe(2);
    expect(course.sections[0]!.units[0]!.lessons[0]!.exercises.every((e: any) => /^en:/.test(e.key))).toBe(true);
  });
});

describe('periksa-materi menangkap data rusak', () => {
  /** Soal pilihan ganda yang benar, lengkap dengan key. */
  const baik = () => {
    const soal: any = { type: 'choice', prompt: 'Pilih', question: 'q', options: ['a', 'b'] };
    soal.key = kunciSoal(soal, 'zh');
    return soal;
  };

  it('soal yang benar tidak punya masalah', () => {
    expect(periksaSoal(baik(), 'zh')).toEqual([]);
  });

  it('key salah, opsi pertama kosong, opsi ganda, dan jenis asing terdeteksi', () => {
    expect(periksaSoal({ ...baik(), key: 'zh:0000000000000000' }, 'zh').join()).toContain('key salah');
    const kosong = { ...baik(), options: ['', 'b'] };
    expect(periksaSoal(kosong, 'zh').join()).toContain('opsi pertama kosong');
    const ganda = { ...baik(), options: ['a', 'a'] };
    expect(periksaSoal(ganda, 'zh').join()).toContain('opsi ganda');
    expect(periksaSoal({ type: 'aneh' }, 'zh')[0]).toContain('tidak dikenal');
  });

  it('kolom wajib yang hilang terdeteksi untuk tiap jenis', () => {
    const kasus: [object, string][] = [
      [{ type: 'listen', prompt: 'p', options: ['a', 'b'] }, 'audio'],
      [{ type: 'build', prompt: 'p', question: 'q' }, 'answer'],
      [{ type: 'match', prompt: 'p', pairs: [] }, 'pairs'],
      [{ type: 'match', prompt: 'p', pairs: [['a']] }, 'bukan dua isi'],
      [{ type: 'dialog', title: 't', lines: [] }, 'lines'],
      [{ type: 'speak', prompt: 'p' }, 'question'],
      [{ type: 'info', title: 't', body: '', examples: [] }, 'tanpa isi'],
    ];
    for (const [soal, kata] of kasus) expect(periksaSoal(soal, 'zh').join()).toContain(kata);
  });

  it('kartu info dengan body kosong tapi ada contoh dianggap sah', () => {
    const soal: any = { type: 'info', title: 't', body: '', examples: [{ hz: '好' }] };
    soal.key = kunciSoal(soal, 'zh');
    expect(periksaSoal(soal, 'zh')).toEqual([]);
  });

  it('id ganda dan jumlah yang salah terdeteksi', () => {
    const course = salin(bacaJson('public/data/course_en.json'));
    const pelajaran = course.sections[0].units[0].lessons;
    pelajaran[1].id = pelajaran[0].id;
    const galat = periksaKursus('course_en.json', course).galat.join('\n');
    expect(galat).toContain('id pelajaran ganda');
    course.sections.pop();
    expect(periksaKursus('course_en.json', course).galat.join('\n')).toContain('jumlah bagian');
  });

  it('JUMLAH_HARAP memuat dua kursus', () => {
    expect(Object.keys(JUMLAH_HARAP)).toEqual(['course.json', 'course_en.json']);
  });

  it('wavValid menolak berkas kosong, bukan RIFF, dan ukuran header yang salah', () => {
    const wav = Buffer.alloc(100);
    wav.write('RIFF', 0, 'ascii');
    wav.writeUInt32LE(92, 4);
    wav.write('WAVE', 8, 'ascii');
    expect(wavValid(wav)).toBe(true);
    expect(wavValid(Buffer.alloc(10))).toBe(false);
    expect(wavValid(Buffer.concat([Buffer.from('JUNK'), wav.subarray(4)]))).toBe(false);
    wav.writeUInt32LE(50, 4);
    expect(wavValid(wav)).toBe(false);
  });

  it('berkas salinan yang diubah ketahuan lewat hash di ASAL.json', () => {
    // Menyalin proyek kecil ke folder sementara lalu merusak satu berkas.
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'cilukata-'));
    try {
      for (const sub of ['public/data', 'public/sounds']) fs.cpSync(path.join(akar, sub), path.join(tmp, sub), { recursive: true });
      expect(periksaMateri(tmp).galat).toEqual([]);
      fs.appendFileSync(path.join(tmp, 'public/data/kamus_anak.json'), ' ');
      expect(periksaMateri(tmp).galat.join('\n')).toContain('kamus_anak.json');
      fs.rmSync(path.join(tmp, 'public/data/ASAL.json'));
      expect(periksaMateri(tmp).galat.join('\n')).toContain('ASAL.json');
    } finally {
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  });
});

describe('salin-materi', () => {
  /** Membuat repo git kecil berisi semua berkas sumber (materi mini) dan mengembalikan jalurnya. */
  function buatSumber(): string {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'sumber-'));
    const mini = {
      title: 'Mini',
      sections: [{ id: 's1', title: 'B', units: [{ id: 'u1', title: 'U', lessons: [
        { id: 'l1', title: 'L', exercises: [
          { type: 'choice', prompt: 'Pilih', question: '你好', options: ['halo', 'maaf'] },
          { type: 'build', prompt: 'Susun', question: 'Aku', answer: ['我', '好'] },
        ] },
      ] }] }],
    };
    for (const b of DAFTAR_BERKAS) {
      const tujuan = path.join(dir, b.dari);
      fs.mkdirSync(path.dirname(tujuan), { recursive: true });
      if (b.dari.endsWith('.wav')) {
        const wav = Buffer.alloc(60);
        wav.write('RIFF', 0, 'ascii');
        wav.writeUInt32LE(52, 4);
        wav.write('WAVE', 8, 'ascii');
        fs.writeFileSync(tujuan, wav);
      } else if (b.dari.endsWith('.json')) fs.writeFileSync(tujuan, JSON.stringify(b.bahasa ? mini : { a: 1 }, null, 1));
      else fs.writeFileSync(tujuan, 'daftar\n');
    }
    const git = (...a: string[]) => execFileSync('git', ['-C', dir, '-c', 'user.name=t', '-c', 'user.email=t@t', ...a], { stdio: 'pipe' });
    git('init', '-q');
    git('add', '-A');
    git('commit', '-q', '-m', 'awal');
    return dir;
  }

  it('menyalin berkas, menambah key, mencatat ASAL.json, dan tidak mengubah sumber', () => {
    const sumber = buatSumber();
    const tujuan = fs.mkdtempSync(path.join(os.tmpdir(), 'tujuan-'));
    try {
      const sebelum = DAFTAR_BERKAS.map((b) => sha256(fs.readFileSync(path.join(sumber, b.dari))));
      const asal = salinMateri({ sumber, tujuan, tanggal: '2026-01-02' });
      const sesudah = DAFTAR_BERKAS.map((b) => sha256(fs.readFileSync(path.join(sumber, b.dari))));
      expect(sesudah).toEqual(sebelum); // repo sumber hanya dibaca
      expect(execFileSync('git', ['-C', sumber, 'status', '--porcelain']).toString()).toBe('');
      expect(asal.tanggal).toBe('2026-01-02');
      expect(asal.commit).toBe(execFileSync('git', ['-C', sumber, 'rev-parse', 'HEAD']).toString().trim());
      expect(asal.berkas).toHaveLength(DAFTAR_BERKAS.length);
      // Berkas non-kursus identik dengan sumber; kursus berbeda hanya karena key.
      const kamus = asal.berkas.find((b: any) => b.ke.endsWith('kamus_anak.json'));
      expect(kamus.sha256).toBe(kamus.sumberSha256);
      expect(kamus.diubah).toBe(false);
      const salinan = JSON.parse(fs.readFileSync(path.join(tujuan, 'public/data/course.json'), 'utf8'));
      const [a, b] = salinan.sections[0].units[0].lessons[0].exercises;
      expect(a.key).toBe(kunciSoal({ type: 'choice', prompt: 'Pilih', question: '你好', options: ['halo', 'maaf'] }, 'zh'));
      expect(b.key).toMatch(/^zh:[0-9a-f]{16}$/);
      const en = JSON.parse(fs.readFileSync(path.join(tujuan, 'public/data/course_en.json'), 'utf8'));
      expect(en.sections[0].units[0].lessons[0].exercises[0].key).toMatch(/^en:/);
      // Hasil pemeriksaan hash lulus untuk salinan ini (jumlah materi mini memang beda, itu bukan urusan hash).
      expect(periksaMateri(tujuan).galat.filter((g: string) => /hash|ukuran|hilang|header/.test(g))).toEqual([]);
      expect(fs.existsSync(path.join(tujuan, 'public/sounds/wrong.wav'))).toBe(true);
    } finally {
      fs.rmSync(sumber, { recursive: true, force: true });
      fs.rmSync(tujuan, { recursive: true, force: true });
    }
  });

  it('berkas sumber yang belum di-commit ditandai tidak bersih', () => {
    const sumber = buatSumber();
    const tujuan = fs.mkdtempSync(path.join(os.tmpdir(), 'tujuan-'));
    try {
      fs.appendFileSync(path.join(sumber, DAFTAR_BERKAS[2]!.dari), ' ');
      const asal = salinMateri({ sumber, tujuan });
      expect(asal.berkas[2].bersihDiSumber).toBe(false);
      expect(asal.berkas[0].bersihDiSumber).toBe(true);
    } finally {
      fs.rmSync(sumber, { recursive: true, force: true });
      fs.rmSync(tujuan, { recursive: true, force: true });
    }
  });

  // Hanya jalan bila repo iOS ada di mesin ini dan masih di commit yang sama dengan ASAL.json.
  const adaIos = fs.existsSync(path.join(SUMBER_IOS, '.git'));
  const komitSama = (() => {
    if (!adaIos) return false;
    try {
      return execFileSync('git', ['-C', SUMBER_IOS, 'rev-parse', 'HEAD']).toString().trim() === bacaJson('public/data/ASAL.json').commit;
    } catch {
      return false;
    }
  })();

  it.skipIf(!komitSama)('salinan nyata sama dengan sumber iOS setelah kolom key dibuang', () => {
    for (const b of bacaJson('public/data/ASAL.json').berkas) {
      const asli = fs.readFileSync(path.join(SUMBER_IOS, b.dari));
      expect(sha256(asli)).toBe(b.sumberSha256);
      if (!b.diubah) continue;
      const salinan = JSON.parse(fs.readFileSync(path.join(akar, b.ke), 'utf8'));
      for (const s of salinan.sections) for (const u of s.units) for (const l of u.lessons) for (const e of l.exercises) delete e.key;
      expect(salinan).toEqual(JSON.parse(asli.toString('utf8')));
    }
  });
});
