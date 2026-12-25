// Tes menyeluruh bahasa Jepang: pilihan bahasa, peta, semua jenis soal, suara, bicara, tab yang belum ada,
// kartu, ulangan kosakata, buku kesalahan, ujian, dan cadangan.
import { act, fireEvent, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { languageInfo } from '@base/entity/app-language.model';
import { allLessons, type Course, type Exercise } from '@base/entity/course.model';
import { applyLearnerName, makeLearnerName, speakerName } from '@base/entity/learner-name.model';
import { adaHasil, bukaAlamat, jawab, klik, tutupSemua } from '@base/helper/testing/main-soal.testing';
import { materiNyata } from '@base/helper/testing/materi.testing';
import { pesan } from '@base/helper/message/id.message';
import { berkasUji, PengenalPalsu, sesiUji } from '@base/helper/testing/sesi.testing';
import { isWord } from '@base/helper/util/kata.util';
import { kunciTingkat } from '@base/helper/util/tingkat.util';
import { clearCourseCache } from '@resolver/course.resolver';
import { resolveKartu } from '@resolver/kartu.resolver';
import { buatCadangan, periksaCadangan, teksCadangan } from '@service/backup.service';
import { ContentFilter } from '@service/content-filter.service';
import { adapted, correctAnswerText } from '@service/grading.service';
import { pilihSuara, SpeechService, type UcapanBrowser } from '@service/speech.service';
import { kataUlangan } from '@service/vocab-review.service';
import { bangunKursus } from '../../tools/bangun-jepang.mjs';

afterEach(tutupSemua);

const NASKAH = `
@bagian ja-s1 | Bagian 1 · Coba | かな | Untuk tes | Dasar
@unit ja-b1 | ひらがな | Coba unit
@kata Kata
学生[がくせい] | pelajar
いえ | rumah
あお | biru
ねこ | kucing
@kalimat Kalimat
私[わたし] は 学生[がくせい] です 。 | Saya pelajar.
これ は いえ です 。 | Ini rumah.
@dialog Salam | Bertemu
Yumi: こんにちは 。 アンディ さん 。 | Selamat siang, Andi.
Andi: こんにちは 。 ゆみ さん 。 | Selamat siang, Yumi.
`;
const contoh = (): Course => bangunKursus([{ nama: '01.txt', teks: NASKAH }]) as Course;

/** Sesi berbahasa Jepang memakai materi contoh (atau materi nyata). */
function sesiJepang(course: Course | null = contoh(), deps: Parameters<typeof sesiUji>[0] = {}) {
  const sesi = sesiUji({ fetcher: (url) => Promise.resolve(url.includes('course_ja') && course ? course : berkasUji(url)), ...deps });
  sesi.suara.suara.add('ja-JP');
  sesi.setLanguage('japanese');
  sesi.progress.setFreeMode(true);
  return sesi;
}

describe('bahasa ketiga', () => {
  it('keterangan bahasa, tingkat, dan data tersimpan', () => {
    expect(languageInfo('japanese')).toMatchObject({ name: 'Jepang', courseFile: 'course_ja.json', voiceLanguage: 'ja-JP', speechLocale: 'ja-JP' });
    expect(pesan(kunciTingkat('japanese', 0))).toBe('Pemula 入門');
    const sesi = sesiJepang();
    sesi.progress.finish({ id: 'ja-b1l1' }, 10);
    sesi.progress.finish({ id: 'u1l1' }, 10);
    expect(sesi.progress.completedInLanguage).toBe(1);
    sesi.setLanguage('mandarin');
    expect(sesi.progress.completedInLanguage).toBe(1);
    sesi.setLanguage('japanese');
    const teks = teksCadangan(buatCadangan(sesi.progress.snapshot(), new Date(), sesi.library.snapshot()));
    const hasil = periksaCadangan(teks);
    expect(hasil.ok && hasil.cadangan.kemajuan.language).toBe('japanese');
    sesi.resetBelajar();
    expect([sesi.language, sesi.progress.completedInLanguage]).toEqual(['japanese', 0]);
  });

  it('nama pelajar menggantikan アンディ, dan pembicara utama memakai nama Latin', () => {
    const budi = makeLearnerName('Budi', '布迪');
    expect(applyLearnerName(budi, 'こんにちは。アンディさん。 Andi san')).toBe('こんにちは。Budiさん。 Budi san');
    expect(speakerName(budi, 'japanese')).toBe('Budi');
  });

  it('kata Jepang dikenali sebagai kata, kalimat tidak', () => {
    for (const k of ['学生', 'いえ', 'コーヒー', 'お母さん']) expect(isWord(k, 'japanese'), k).toBe(true);
    for (const k of ['これはいえです。', 'house', 'わたしはがくせいですからね']) expect(isWord(k, 'japanese'), k).toBe(false);
    expect(isWord('いえ', 'mandarin')).toBe(false);
  });

  it('susun kalimat disambung tanpa spasi, jawaban ketik ditampilkan, dan opsi kana tidak jadi soal baca', () => {
    expect(correctAnswerText({ type: 'build', answer: ['これ', 'は', 'いえ'] })).toBe('これはいえ');
    expect(correctAnswerText({ type: 'write', answer: ['えき', 'eki'] })).toBe('えき · eki');
    expect(adapted({ type: 'listen', prompt: 'Apa artinya?', audio: 'いえ', options: ['いえ', 'あお'] }, true, false)).toBeNull();
  });

  it('Mode Anak menyaring kata Jepang yang tidak pantas', () => {
    for (const s of ['ビールをのみます', 'たばこ', 'こいびと', 'デート']) expect(ContentFilter.hasTrigger(s), s).toBe(true);
    expect(ContentFilter.hasTrigger('わたしはがくせいです')).toBe(false);
    expect(allLessons(ContentFilter.kids(materiNyata('japanese')).course).length).toBe(allLessons(materiNyata('japanese')).length);
  });
});

describe('suara Jepang', () => {
  it('kana dibaca ja-JP; kanji ikut bahasa yang dipelajari', () => {
    const lang: string[] = [];
    let bawaan = 'ja-JP';
    const mesin = { getVoices: () => [{ name: 'Kyoko', lang: 'ja-JP' }], speak: (u: UcapanBrowser) => { lang.push(u.lang); }, cancel() {}, addEventListener() {} };
    const s = new SpeechService({ mesin, buatUcapan: (text) => ({ text, lang: '', rate: 1, pitch: 1, volume: 1, voice: null }), bahasaBawaan: () => bawaan });
    s.speak('いえ');
    s.speak('学生');
    bawaan = 'zh-CN';
    s.speak('学生');
    s.speak('ねこ');
    expect(lang).toEqual(['ja-JP', 'ja-JP', 'zh-CN', 'ja-JP']);
    expect(pilihSuara([{ name: 'Kyoko', lang: 'ja_JP' }], 'ja-JP')?.name).toBe('Kyoko');
  });
});

describe('layar', () => {
  it('tingkat lanjut belum bisa diunduh: materi awal tetap tampil, dan muncul sesudah tersambung tanpa memuat ulang', async () => {
    clearCourseCache();
    let putus = true;
    const sesi = sesiUji({
      fetcher: async (url) => {
        if (putus && url.includes('course_ja_')) throw new TypeError('Failed to fetch');
        return berkasUji(url);
      },
    });
    sesi.setLanguage('japanese');
    const awal = await sesi.course();
    expect(awal.sections.map((s) => s.level)).not.toContain('N4');
    putus = false;
    expect((await sesi.course()).sections.map((s) => s.level)).toContain('N4');
    clearCourseCache();
  });

  it('pilih Jepang dari peta: unit tampil, tab Menulis dan Video Call ada, peringatan bila tak ada suara', async () => {
    const sesi = sesiUji();
    const { akar } = await bukaAlamat(sesi, '/peta');
    await act(async () => { fireEvent.change(screen.getByRole('combobox', { name: 'Bahasa yang dipelajari' }), { target: { value: 'japanese' } }); });
    for (let i = 0; i < 20 && !akar.textContent!.includes('Hiragana'); i++) await act(async () => { await new Promise((r) => setTimeout(r, 5)); });
    expect(sesi.language).toBe('japanese');
    expect(akar.textContent).toContain('Hiragana: あ sampai そ');
    expect(screen.getByRole('link', { name: 'Menulis' })).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Video Call' })).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Kamus' })).toBeTruthy();
    expect(akar.textContent).toContain('suara bahasa Jepang');
    expect(document.documentElement.dataset.bahasa).toBe('japanese');
  });

  it('tampilan Inggris: judul pelajaran di peta dan panel mulai ikut Inggris, tampilan Indonesia tetap', async () => {
    for (const [bahasa, judul, percakapan] of [['en', ['Vowels', 'K row'], 'Off to school'], ['id', ['Vokal', 'Baris K'], 'Berangkat sekolah']] as const) {
      clearCourseCache();
      const sesi = sesiJepang(null);
      sesi.tampilan.pilih(bahasa);
      const unit = materiNyata('japanese').sections.flatMap((s) => s.units);
      const dialog = allLessons(materiNyata('japanese')).find((l) => l.subtitle === 'Berangkat sekolah')!;
      const bukaUnit = (id: string) => bukaAlamat(sesi, `/unit/${id}`);
      let { akar } = await bukaUnit(unit[0]!.id);
      const teks = [...akar.querySelectorAll('.kartu-pelajaran__judul')].map((e) => e.textContent);
      expect(teks.slice(0, 2)).toEqual(judul);
      ({ akar } = await bukaUnit(unit.find((u) => u.lessons.some((l) => l.id === dialog.id))!.id));
      fireEvent.click(akar.querySelector(`[data-pelajaran="${dialog.id}"]`)!);
      expect(document.body.textContent).toContain(percakapan);
      if (bahasa === 'en') expect(document.body.textContent).not.toContain('Berangkat sekolah');
      sesi.tampilan.pilih('id');
      await tutupSemua();
    }
  });

  it('/panggilan di bahasa Jepang menampilkan topik Video Call Jepang (tidak ada keterangan belum ada)', async () => {
    const { akar } = await bukaAlamat(sesiJepang(), '/panggilan');
    expect(akar.textContent).toContain('Perkenalan');
    expect(akar.textContent).not.toContain('belum ada');
  });

  it('peta: hanya bagian N2 dan N1 yang berlabel beta', async () => {
    const bagian = (n: number, level: string) => `@bagian ja-s${n} | Bagian ${n} · ${level} | か | s | ${level}\n@unit ja-b${n} | u | Unit ${level}\n@kata K\nやま | gunung\nかわ | sungai\n`;
    const teks = ['N5', 'N3', 'N2', 'N1'].map((level, i) => bagian(i + 1, level)).join('');
    const kursus = bangunKursus([{ nama: '01.txt', teks }]) as Course;
    const sesi = sesiJepang(kursus);
    const { akar } = await bukaAlamat(sesi, '/peta');
    expect([...akar.querySelectorAll('.tingkat__baris strong')].map((b) => b.querySelector('.tingkat__beta')?.textContent ?? '-')).toEqual(['-', '-', 'beta', 'beta']);
    const n1 = await bukaAlamat(sesi, `/peta/${kursus.sections[3]!.id}`);
    expect(n1.akar.querySelector('.bagian__beta')?.textContent).toBe('beta');
  });

  it('tentang: materi Jepang ditulis AI, belum dicek penutur asli, N2 dan N1 beta', async () => {
    const { akar } = await bukaAlamat(sesiJepang(), '/profil');
    for (const kalimat of ['ditulis AI', 'belum dicek penutur asli', 'N2 dan N1 masih beta']) expect(akar.textContent).toContain(kalimat);
  });

  it('profil menampilkan Jepang dan penjelasan nama', async () => {
    const { akar } = await bukaAlamat(sesiJepang(), '/profil');
    expect(akar.textContent).toContain('Pelajar Jepang');
    expect(akar.textContent).toContain(pesan('profil.nama.jepang.asli'));
    expect(akar.querySelector('input[lang="zh-CN"]')).toBeNull();
  });

  it('semua pelajaran materi contoh dan materi nyata bisa dimainkan sampai hasil, termasuk soal ketik', async () => {
    for (const course of [contoh(), materiNyata('japanese')]) {
      const sesi = sesiJepang(course);
      sesi.modes.chooseAdult();
      const langkah = process.env.SEMUA_PELAJARAN ? 1 : 5;
      const semua = allLessons(course);
      for (const l of semua.filter((_, i) => i < 4 || i % langkah === 0)) {
        const { akar } = await bukaAlamat(sesi, `/pelajaran/${l.id}`);
        for (const s of l.exercises.map((e) => adapted(e, false, true)).filter((e): e is Exercise => e !== null)) {
          expect(adaHasil(akar), `${l.id} berakhir terlalu cepat`).toBe(false);
          jawab(akar, s, true);
        }
        expect(adaHasil(akar), l.id).toBe(true);
        expect(sesi.progress.isCompleted(l), l.id).toBe(true);
      }
      await tutupSemua();
    }
  }, 600_000);

  it('soal ketik salah masuk buku kesalahan dan jawabannya ditampilkan', async () => {
    const sesi = sesiJepang();
    const l = allLessons(contoh())[0]!;
    const { akar } = await bukaAlamat(sesi, `/pelajaran/${l.id}`);
    for (const s of l.exercises) {
      if (s.type !== 'write') { jawab(akar, s, true); continue; }
      fireEvent.change(screen.getByRole('textbox'), { target: { value: 'salah' } });
      klik(akar, 'Periksa');
      expect(akar.textContent).toContain(correctAnswerText(s));
      klik(akar, 'Lanjut');
      break;
    }
    await tutupSemua();
    const buku = await bukaAlamat(sesi, '/buku');
    expect(buku.akar.textContent).toContain('ねこ · neko');
  });

  it('soal bicara: pengenal ja-JP, kanji diterima, salah ditolak', async () => {
    const pengenal = new PengenalPalsu();
    const sesi = sesiJepang(contoh(), { recognizer: pengenal });
    sesi.modes.chooseAdult();
    const l = allLessons(contoh())[1]!;
    const { akar } = await bukaAlamat(sesi, `/pelajaran/${l.id}`);
    for (const s of l.exercises) {
      if (s.type !== 'speak') { jawab(akar, s, true); continue; }
      klik(akar, 'Ketuk untuk bicara');
      expect(pengenal.mulai).toEqual(['ja-JP']);
      await act(async () => { pengenal.selesaikan({ status: 'ok', heard: ['ぜんぜんちがう'] }); });
      expect(akar.querySelector('.bicara__terdengar--lulus')).toBeNull();
      klik(akar, 'Ulangi');
      await act(async () => { pengenal.selesaikan({ status: 'ok', heard: ['わたしはがくせいです'] }); });
      expect(akar.querySelector('.bicara__terdengar--lulus')).not.toBeNull();
      klik(akar, 'Periksa');
      klik(akar, 'Lanjut');
    }
    expect(adaHasil(akar)).toBe(true);
  });

  it('kata tersimpan, ulangan kosakata, dan kartu Mode Anak', async () => {
    const sesi = sesiJepang();
    const course = await sesi.course();
    const l = allLessons(course)[0]!;
    sesi.progress.finish(l, 10);
    expect(kataUlangan(course, sesi.progress).map((k) => k.word)).toEqual(['学生', 'いえ', 'あお', 'ねこ']);
    sesi.library.toggleSave({ word: '学生', py: 'がくせい · gakusei', meaning: 'pelajar', asal: 'materi' });
    expect((await resolveKartu(sesi)).map((k) => k.word)).toEqual(['学生']);
    const { akar } = await bukaAlamat(sesi, '/ulangan');
    expect(akar.textContent).toContain('学生');
  });

  it('ujian unit dan peta tetap jalan untuk Jepang', async () => {
    const sesi = sesiJepang();
    for (const l of allLessons(await sesi.course())) sesi.progress.finish(l, 1);
    const { akar } = await bukaAlamat(sesi, '/ujian/ja-b1');
    expect(akar.textContent).toContain('Ujian');
    expect(akar.textContent).toContain('Unit 1');
  });
});
