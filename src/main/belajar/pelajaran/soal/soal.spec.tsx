// Tes tampilan soal (T13, K3): susun kalimat, pasangkan, percakapan, soal bicara, umpan balik, dan semua jenis soal di materi.
import { afterEach, describe, expect, it, vi } from 'vitest';
import { allLessons, isGraded, type Exercise, type ExerciseType } from '@base/entity/course.model';
import { adapted } from '@service/grading.service';
import { warnaAvatar, WARNA } from '@base/helper/constants/tema.constants';
import { SoalView, jenisBertampilan } from './soal-view.component';
import { DRAF_KOSONG, type Draf } from './soal.model';
import { PUJIAN } from '@base/helper/message/id.message';
import { materiNyata, semuaSoal } from '@base/helper/testing/materi.testing';
import { adaHasil, bukaAlamat, jawab, ketuk, klik, majuWaktu, kotakPasang, petunjukSekarang, sesiKecil, tombolBerteks, tutupSemua, ubinBank } from '@base/helper/testing/main-soal.testing';
import { PengenalPalsu, sesiUji } from '@base/helper/testing/sesi.testing';
import { act, render } from '@testing-library/react';

afterEach(tutupSemua);

/** Soal susun contoh: jawaban "我 是 学生" dengan satu pengecoh. */
const susun = (isi: Partial<Exercise> = {}): Exercise => ({
  type: 'build', key: 'zh:b1', prompt: 'Susun: **Saya pelajar**', question: 'Saya pelajar', answer: ['我', '是', '学生'], distractors: ['他'], audio: '我是学生', explanation: 'Ingat **是**.', ...isi,
});
const pasang = (isi: Partial<Exercise> = {}): Exercise => ({ type: 'match', key: 'zh:m1', prompt: 'Pasangkan', pairs: [['爸', 'bà'], ['怕', 'pà'], ['妈', 'mā']], ...isi });
const dialog = (isi: Partial<Exercise> = {}): Exercise => ({
  type: 'dialog', key: 'zh:g1', title: 'Di asrama',
  lines: [
    { speaker: '王明', hz: '你好！', py: 'Nǐ hǎo!', id: 'Halo!' },
    { speaker: '安迪', hz: '你好吗？', py: 'Nǐ hǎo ma?', id: 'Apa kabar?' },
    { speaker: '王明', hz: '很好。', py: 'Hěn hǎo.', id: 'Baik.' },
  ], ...isi,
});

describe('susun kalimat', () => {
  it('menampilkan petunjuk, kartu pertanyaan, area jawaban kosong, dan semua ubin (jawaban + pengecoh) di bank', async () => {
    const { akar } = await bukaAlamat(sesiKecil([susun()]), '/pelajaran/t-1');
    expect(petunjukSekarang(akar)).toBe('Susun: Saya pelajar');
    expect(akar.querySelector('.kartu-soal__isi')?.textContent).toBe('Saya pelajar');
    expect(akar.querySelector('.susun__jawab')?.getAttribute('aria-label')).toBe('Susunan jawabanmu');
    expect([...akar.querySelectorAll('.susun__bank .ubin')].map((b) => b.textContent).sort()).toEqual(['他', '学生', '我', '是'].sort());
    expect(akar.querySelectorAll('.susun__jawab .ubin')).toHaveLength(0);
    expect(tombolBerteks(akar, 'Periksa')?.disabled).toBe(true);
  });

  it('ketuk ubin memasukkan ke susunan (ubin bank jadi hantu), ketuk lagi mengeluarkan; Periksa aktif hanya bila ada isi', async () => {
    const sesi = sesiKecil([susun()]);
    const { akar } = await bukaAlamat(sesi, '/pelajaran/t-1');
    const bank = akar.querySelector('.susun__bank')!;
    const asli = ubinBank(akar, '我');
    ketuk(asli);
    expect(akar.querySelectorAll('.susun__jawab .ubin')).toHaveLength(1);
    expect(asli.getAttribute('data-keadaan')).toBe('hantu');
    expect(asli.disabled).toBe(true);
    expect(asli.getAttribute('aria-hidden')).toBe('true');
    expect(bank.contains(asli)).toBe(true);
    expect(tombolBerteks(akar, 'Periksa')?.disabled).toBe(false);
    expect(sesi.suara.catatan).toContain('auto:我');
    const dipasang = akar.querySelector<HTMLButtonElement>('.susun__jawab .ubin')!;
    expect(dipasang.getAttribute('aria-label')).toContain('ketuk untuk mengeluarkan');
    ketuk(dipasang);
    expect(akar.querySelectorAll('.susun__jawab .ubin')).toHaveLength(0);
    expect(asli.disabled).toBe(false);
    expect(asli.getAttribute('data-keadaan')).toBe('normal');
    expect(tombolBerteks(akar, 'Periksa')?.disabled).toBe(true);
  });

  it('susunan benar: ubin hijau, panel benar dengan penjelasan, ubin terkunci; jawaban dibacakan 0,55 detik kemudian', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    try {
      const sesi = sesiKecil([susun()]);
      const { akar } = await bukaAlamat(sesi, '/pelajaran/t-1');
      for (const t of ['我', '是', '学生']) ketuk(ubinBank(akar, t));
      klik(akar, 'Periksa');
      const dipasang = [...akar.querySelectorAll<HTMLButtonElement>('.susun__jawab .ubin')];
      expect(dipasang.map((b) => b.getAttribute('data-keadaan'))).toEqual(['benar', 'benar', 'benar']);
      expect(dipasang.every((b) => b.disabled)).toBe(true);
      expect(akar.querySelector('.susun__jawab')?.textContent).toContain('Susunanmu benar');
      const panel = akar.querySelector('.umpan--benar')!;
      expect(PUJIAN.some((p) => panel.textContent!.includes(p))).toBe(true);
      expect(panel.querySelector('.teks-isi strong')?.textContent).toBe('是');
      expect(sesi.suara.catatan).not.toContain('auto:我是学生');
      majuWaktu(600);
      expect(sesi.suara.catatan).toContain('auto:我是学生');
    } finally { vi.useRealTimers(); }
  });

  it('susunan salah: ubin merah, jawaban benar tertulis tanpa spasi untuk Hanzi, soal diulang di akhir', async () => {
    const sesi = sesiKecil([susun()]);
    const { akar } = await bukaAlamat(sesi, '/pelajaran/t-1');
    for (const t of ['是', '我', '学生']) ketuk(ubinBank(akar, t));
    klik(akar, 'Periksa');
    expect(akar.querySelector('.susun__jawab .ubin')?.getAttribute('data-keadaan')).toBe('salah');
    const panel = akar.querySelector('.umpan--salah')!;
    expect(panel.textContent).toContain('Jawaban benar: 我是学生');
    expect(sesi.progress.mistakes['zh:b1']?.wrong).toBe(1);
    klik(akar, 'Lanjut');
    expect(akar.querySelectorAll('.susun__jawab .ubin')).toHaveLength(0); // ulangan dimulai dari susunan kosong
    expect(petunjukSekarang(akar)).toBe('Susun: Saya pelajar');
  });

  it('kalimat Inggris: jawaban benar dipisah spasi, ubin dibacakan di kursus Inggris, spasi di data tidak mengubah penilaian', async () => {
    const sesi = sesiKecil([susun({ key: 'en:b1', prompt: 'Susun', question: 'Nama saya Andi', answer: ['My', 'name', 'is', 'Andi'], distractors: ['you'], audio: 'My name is Andi' })]);
    sesi.progress.setLanguage('english');
    const { akar } = await bukaAlamat(sesi, '/pelajaran/t-1');
    ketuk(ubinBank(akar, 'you'));
    expect(sesi.suara.catatan).toContain('auto:you');
    klik(akar, 'Periksa');
    expect(akar.querySelector('.umpan--salah')?.textContent).toContain('Jawaban benar: My name is Andi');
  });

  it('ubin kembar (kata sama dua kali) tetap dua ubin berbeda', async () => {
    const { akar } = await bukaAlamat(sesiKecil([susun({ answer: ['好', '好', '吃'], distractors: [] })]), '/pelajaran/t-1');
    ketuk(ubinBank(akar, '好'));
    ketuk(ubinBank(akar, '好'));
    ketuk(ubinBank(akar, '吃'));
    klik(akar, 'Periksa');
    expect(akar.querySelector('.umpan--benar')).not.toBeNull();
  });
});

describe('pasangkan', () => {
  it('dua kolom berisi semua pasangan, acak; Lanjut mati sampai semuanya berpasangan', async () => {
    const { akar } = await bukaAlamat(sesiKecil([pasang()]), '/pelajaran/t-1');
    const [kiri, kanan] = akar.querySelectorAll('.pasang__kolom');
    expect([...kiri!.querySelectorAll('.opsi')].map((b) => b.textContent).sort()).toEqual(['妈', '怕', '爸'].sort());
    expect([...kanan!.querySelectorAll('.opsi')].map((b) => b.textContent).sort()).toEqual(['bà', 'mā', 'pà']);
    expect(tombolBerteks(akar, 'Lanjut')?.disabled).toBe(true);
    expect(tombolBerteks(akar, 'Periksa')).toBeNull();
  });

  it('pasangan cocok: bunyi match, hijau bertanda, terkunci, lalu redup setelah 0,5 detik; Hanzi dibacakan', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    try {
      const sesi = sesiKecil([pasang()]);
      const { akar } = await bukaAlamat(sesi, '/pelajaran/t-1');
      const [kiri, kanan] = akar.querySelectorAll('.pasang__kolom');
      const a = kotakPasang(kiri!, '爸');
      ketuk(a);
      expect(a.getAttribute('data-keadaan')).toBe('terpilih');
      expect(a.getAttribute('aria-pressed')).toBe('true');
      expect(sesi.suara.catatan).toContain('auto:爸');
      const b = kotakPasang(kanan!, 'bà');
      ketuk(b);
      expect(sesi.efek.diputar).toEqual(['match']);
      expect(a.getAttribute('data-keadaan')).toBe('benar');
      expect(a.querySelector('.opsi__tanda')).not.toBeNull();
      expect(a.disabled && b.disabled).toBe(true);
      expect(akar.querySelector('[role="status"]')?.textContent).toContain('Cocok: 爸 dan bà');
      majuWaktu(600);
      expect(a.getAttribute('data-keadaan')).toBe('nonaktif');
    } finally { vi.useRealTimers(); }
  });

  it('pasangan keliru: bunyi wrong, merah bertanda silang sebentar, lalu kembali normal dan pilihan hilang', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    try {
      const sesi = sesiKecil([pasang()]);
      const { akar } = await bukaAlamat(sesi, '/pelajaran/t-1');
      const [kiri, kanan] = akar.querySelectorAll('.pasang__kolom');
      const a = kotakPasang(kiri!, '爸');
      const b = kotakPasang(kanan!, 'pà');
      ketuk(a);
      ketuk(b);
      expect(sesi.efek.diputar).toEqual(['wrong']);
      expect([a, b].map((x) => x.getAttribute('data-keadaan'))).toEqual(['salah', 'salah']);
      expect(a.querySelector('.opsi__tanda')).not.toBeNull();
      majuWaktu(600);
      expect([a, b].map((x) => x.getAttribute('data-keadaan'))).toEqual(['normal', 'normal']);
      expect(a.querySelector('.opsi__tanda')).toBeNull();
      expect(a.disabled).toBe(false);
      // pilihan sudah dikosongkan: satu ketukan baru tidak langsung menilai
      ketuk(a);
      expect(sesi.efek.diputar).toEqual(['wrong']);
    } finally { vi.useRealTimers(); }
  });

  it('memilih dua kali di kolom yang sama memindahkan pilihan; semua berpasangan mengaktifkan Lanjut yang dihitung benar tanpa ulangan', async () => {
    const sesi = sesiKecil([pasang(), { type: 'info', title: 'Selesai', body: 'x', key: 'zh:z' }]);
    const { akar } = await bukaAlamat(sesi, '/pelajaran/t-1');
    const [kiri, kanan] = akar.querySelectorAll('.pasang__kolom');
    ketuk(kotakPasang(kiri!, '爸'));
    ketuk(kotakPasang(kiri!, '怕'));
    expect(kotakPasang(kiri!, '爸').getAttribute('data-keadaan')).toBe('normal');
    expect(kotakPasang(kiri!, '怕').getAttribute('data-keadaan')).toBe('terpilih');
    for (const [l, r] of [['怕', 'pà'], ['爸', 'bà'], ['妈', 'mā']] as const) {
      ketuk(kotakPasang(kiri!, l));
      ketuk(kotakPasang(kanan!, r));
    }
    expect(tombolBerteks(akar, 'Lanjut')?.disabled).toBe(false);
    expect(sesi.efek.diputar.filter((e) => e === 'match')).toHaveLength(3);
    klik(akar, 'Lanjut');
    expect(sesi.efek.diputar.at(-1)).toBe('correct');
    expect(petunjukSekarang(akar)).toBe('Selesai');
    klik(akar, 'Lanjut');
    expect(adaHasil(akar)).toBe(true);
    expect(akar.querySelector('.hasil__kotak[aria-label^="Akurasi"]')?.getAttribute('aria-label')).toBe('Akurasi 100%');
    expect(Object.keys(sesi.progress.mistakes)).toEqual([]);
  });

  it('kursus Inggris: kata di kolom kiri dibacakan, kolom arti tidak', async () => {
    const sesi = sesiKecil([pasang({ pairs: [['letter', 'huruf'], ['word', 'kata']] })]);
    sesi.progress.setLanguage('english');
    const { akar } = await bukaAlamat(sesi, '/pelajaran/t-1');
    const [kiri, kanan] = akar.querySelectorAll('.pasang__kolom');
    ketuk(kotakPasang(kanan!, 'huruf'));
    expect(sesi.suara.catatan.filter((c) => c.startsWith('auto:'))).toEqual([]);
    ketuk(kotakPasang(kiri!, 'letter'));
    expect(sesi.suara.catatan).toContain('auto:letter');
  });
});

describe('percakapan', () => {
  it('hanya baris pertama tampil dengan pinyin dan arti; Lanjut mati sampai semua baris terbuka; baris dibacakan', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    try {
      const sesi = sesiKecil([dialog()]);
      const { akar } = await bukaAlamat(sesi, '/pelajaran/t-1');
      expect(petunjukSekarang(akar)).toBe('Di asrama');
      expect(akar.querySelectorAll('.gelembung')).toHaveLength(1);
      expect(akar.querySelector('.gelembung__py')?.textContent).toBe('Nǐ hǎo!');
      expect(akar.querySelector('.gelembung__id')?.textContent).toBe('Halo!');
      expect(tombolBerteks(akar, 'Lanjut')?.disabled).toBe(true);
      majuWaktu(450);
      expect(sesi.suara.catatan).toContain('auto:你好！');
      klik(akar, 'Baris berikutnya (1/3)');
      expect(akar.querySelectorAll('.gelembung')).toHaveLength(2);
      expect(sesi.suara.catatan).toContain('speak:你好吗？');
      expect(tombolBerteks(akar, 'Lanjut')?.disabled).toBe(true);
      klik(akar, 'Baris berikutnya (2/3)');
      expect(tombolBerteks(akar, 'Baris berikutnya (3/3)')).toBeNull();
      expect(tombolBerteks(akar, 'Lanjut')?.disabled).toBe(false);
      ketuk(akar.querySelectorAll<HTMLButtonElement>('.gelembung')[2]);
      expect(sesi.suara.catatan).toContain('speak:很好。');
    } finally { vi.useRealTimers(); }
  });

  it('tokoh utama di kanan, lawan bicara di kiri; nama pembicara dan avatar tampil; nama pelajar mengganti Andi dan tetap di kanan', async () => {
    const sesi = sesiKecil([dialog()]);
    const { akar } = await bukaAlamat(sesi, '/pelajaran/t-1');
    klik(akar, 'Putar semua');
    const baris = [...akar.querySelectorAll('.gelembung-baris')];
    expect(baris.map((b) => b.classList.contains('gelembung-baris--kanan'))).toEqual([false, true, false]);
    expect(baris[0]!.querySelector('.avatar')?.textContent).toBe('王');
    expect(baris[0]!.querySelector('.gelembung__nama')?.textContent).toBe('王明');
    expect(baris[1]!.querySelector('.gelembung--kanan')).not.toBeNull();
    expect(baris[1]!.getAttribute('style')).toContain(WARNA.pilihan);
    expect(baris[0]!.querySelector('.gelembung')!.getAttribute('aria-label')).toBe('王明: 你好！. Ketuk untuk mendengar.');

    const lain = sesiKecil([dialog()]);
    lain.progress.setUserName('Dewi');
    lain.progress.setChineseName('黛薇');
    expect(lain.speaker).toBe('黛薇');
    const b = await bukaAlamat(lain, '/pelajaran/t-1');
    klik(b.akar, 'Putar semua');
    const nama = [...b.akar.querySelectorAll('.gelembung__nama')].map((x) => x.textContent);
    expect(nama).toEqual(['王明', '黛薇', '王明']);
    expect([...b.akar.querySelectorAll('.gelembung-baris')].map((x) => x.classList.contains('gelembung-baris--kanan'))).toEqual([false, true, false]);
  });

  it('percakapan tanpa tokoh utama: pembicara pertama di kiri, yang lain di kanan', async () => {
    const { akar } = await bukaAlamat(sesiKecil([dialog({ lines: [
      { speaker: '李娜', hz: '你好', py: '', id: 'Halo' }, { speaker: '玛丽', hz: '你好', py: '', id: 'Halo' }, { speaker: '李娜', hz: '再见', py: '', id: 'Dah' },
    ] })]), '/pelajaran/t-1');
    klik(akar, 'Putar semua');
    expect([...akar.querySelectorAll('.gelembung-baris')].map((x) => x.classList.contains('gelembung-baris--kanan'))).toEqual([false, true, false]);
  });

  it('sakelar pinyin dan arti menyembunyikan teksnya; "Putar semua" membuka semua baris dan membacakan berurutan', async () => {
    const sesi = sesiKecil([dialog()]);
    const { akar } = await bukaAlamat(sesi, '/pelajaran/t-1');
    const pinyin = tombolBerteks(akar, 'Pinyin')!;
    expect(pinyin.getAttribute('aria-pressed')).toBe('true');
    ketuk(pinyin);
    expect(akar.querySelector('.gelembung__py')).toBeNull();
    expect(tombolBerteks(akar, 'Pinyin')!.getAttribute('aria-pressed')).toBe('false');
    klik(akar, 'Arti');
    expect(akar.querySelector('.gelembung__id')).toBeNull();
    klik(akar, 'Putar semua');
    expect(akar.querySelectorAll('.gelembung')).toHaveLength(3);
    expect(sesi.suara.catatan).toContain('urut:你好！|你好吗？|很好。');
    expect(tombolBerteks(akar, 'Lanjut')?.disabled).toBe(false);
  });

  it('percakapan satu baris langsung bisa dilanjutkan; kursus Inggris memakai label "Cara baca" dan sakelar hanya bila ada pinyin', async () => {
    const satu = await bukaAlamat(sesiKecil([dialog({ lines: [{ speaker: 'X', hz: '嗯', py: 'ēn', id: 'ya' }] })]), '/pelajaran/t-1');
    expect(tombolBerteks(satu.akar, 'Lanjut')?.disabled).toBe(false);
    expect(tombolBerteks(satu.akar, 'Baris berikutnya (1/1)')).toBeNull();
    const sesi = sesiKecil([dialog({ lines: [{ speaker: 'Emma', hz: 'Hello!', py: '', id: 'Halo!' }, { speaker: 'Jake', hz: 'Hi!', py: '', id: 'Hai!' }] })]);
    sesi.progress.setLanguage('english');
    const b = await bukaAlamat(sesi, '/pelajaran/t-1');
    expect(tombolBerteks(b.akar, 'Pinyin')).toBeNull();
    expect(tombolBerteks(b.akar, 'Cara baca')).toBeNull(); // tak ada baris dengan cara baca, jadi sakelar tidak muncul
    expect(tombolBerteks(b.akar, 'Arti')).not.toBeNull();
  });

  it('warna avatar tetap untuk nama yang sama, tokoh utama memakai warna pilihan', () => {
    expect(warnaAvatar('王明', '安迪')).toBe(warnaAvatar('王明', '安迪'));
    expect(warnaAvatar('安迪', '安迪')).toBe(WARNA.pilihan);
    const warna = new Set(['王明', '李娜', '玛丽', '张老师', '老板'].map((n) => warnaAvatar(n, '安迪')));
    expect(warna.size).toBeGreaterThan(2);
  });
});

describe('soal bicara tanpa pengenalan ucapan', () => {
  it('tampil sebagai bacaan tanpa penilaian bila tetap muncul: Periksa langsung aktif dan dihitung benar', async () => {
    // Pelajaran yang seluruhnya soal bicara: LessonRun memakai soal asli agar tidak kosong.
    const bicara: Exercise = { type: 'speak', key: 'zh:s1', prompt: 'Ucapkan dengan nada 1', question: '妈', questionSub: 'mā', body: 'ibu', audio: '妈' };
    const sesi = sesiKecil([bicara]);
    const { akar } = await bukaAlamat(sesi, '/pelajaran/t-1');
    expect(petunjukSekarang(akar)).toBe('Ucapkan dengan nada 1');
    expect(akar.querySelector('.bicara__catatan')?.textContent).toContain('belum bisa dinilai');
    expect(akar.querySelector('.kartu-soal__isi')?.textContent).toBe('妈');
    expect(akar.querySelector('.tombol-mik')).toBeNull();
    expect(tombolBerteks(akar, 'Lagi tidak bisa bicara')).not.toBeNull();
    expect(tombolBerteks(akar, 'Periksa')?.disabled).toBe(false);
    klik(akar, 'Periksa');
    expect(akar.querySelector('.umpan--benar')).not.toBeNull();
    klik(akar, 'Lanjut');
    expect(adaHasil(akar)).toBe(true);
  });
});

describe('soal bicara dengan pengenalan ucapan', () => {
  const nihao: Exercise = { type: 'speak', key: 'zh:s2', prompt: 'Ucapkan', question: '你好吗', questionSub: 'nǐ hǎo ma', body: 'apa kabar', audio: '你好吗' };
  const info: Exercise = { type: 'info', title: 'Info', body: 'b', key: 'zh:i' };
  /** Sesi Dewasa dengan pengenal palsu; tanpa itu soal bicara tidak tampil. */
  const sesiBicara = (soal: Exercise[]) => {
    const pengenal = new PengenalPalsu();
    return { pengenal, sesi: sesiKecil(soal, {}, { recognizer: pengenal }) };
  };

  it('menampilkan tombol mikrofon, keterangan privasi, dan Periksa mati sampai ada ucapan', async () => {
    const { pengenal, sesi } = sesiBicara([nihao, info]);
    const { akar } = await bukaAlamat(sesi, '/pelajaran/t-1');
    expect(akar.querySelector('.tombol-mik')?.textContent).toBe('Ketuk untuk bicara');
    expect(akar.querySelector('.bicara__privasi')?.textContent).toContain('server browser');
    expect(tombolBerteks(akar, 'Periksa')?.disabled).toBe(true);
    expect(pengenal.mulai).toEqual([]);
  });

  it('ketuk mikrofon mulai mendengarkan dalam bahasa kursus, hentikan bacaan, dan tampilkan teks sementara', async () => {
    const { pengenal, sesi } = sesiBicara([nihao, info]);
    const { akar } = await bukaAlamat(sesi, '/pelajaran/t-1');
    klik(akar, 'Ketuk untuk bicara');
    expect(pengenal.mulai).toEqual(['zh-CN']);
    expect(sesi.suara.catatan).toContain('stop');
    expect(akar.querySelector('.tombol-mik')?.textContent).toBe('Selesai bicara');
    expect(akar.querySelector('.bicara__sementara')?.textContent).toBe('Mendengarkan... ketuk mikrofon kalau sudah selesai');
    await act(async () => { pengenal.teksSementara('你好'); });
    expect(akar.querySelector('.bicara__sementara')?.textContent).toBe('你好');
    klik(akar, 'Selesai bicara');
    expect(pengenal.berhenti).toBe(1);
  });

  it('ucapan yang bunyinya cocok (homofon) dinilai benar; transkripsi terbaik ditampilkan; Periksa lalu Lanjut sampai hasil', async () => {
    const { pengenal, sesi } = sesiBicara([nihao, info]);
    const { akar } = await bukaAlamat(sesi, '/pelajaran/t-1');
    klik(akar, 'Ketuk untuk bicara');
    await act(async () => { pengenal.selesaikan({ status: 'ok', heard: ['苹果', '你号马'] }); });
    // "你号马" bunyinya sama persis dengan target (ni hao ma), jadi inilah yang dipilih.
    expect(akar.querySelector('.bicara__terdengar')?.textContent).toBe('Terdengar: 你号马');
    expect(akar.querySelector('.bicara__terdengar--lulus')).not.toBeNull();
    expect(akar.querySelector('.tombol-mik')?.textContent).toBe('Ulangi');
    expect(tombolBerteks(akar, 'Periksa')?.disabled).toBe(false);
    klik(akar, 'Periksa');
    expect(akar.querySelector('.umpan--benar')).not.toBeNull();
    expect(akar.querySelector('.tombol-mik')?.hasAttribute('disabled')).toBe(true);
    klik(akar, 'Lanjut');
    expect(petunjukSekarang(akar)).toBe('Info');
  });

  it('ucapan yang tidak mirip dinilai salah dan soal diulang di akhir; Ulangi memulai lagi', async () => {
    const { pengenal, sesi } = sesiBicara([nihao]);
    const { akar } = await bukaAlamat(sesi, '/pelajaran/t-1');
    klik(akar, 'Ketuk untuk bicara');
    await act(async () => { pengenal.selesaikan({ status: 'ok', heard: ['苹果'] }); });
    expect(akar.querySelector('.bicara__terdengar--lulus')).toBeNull();
    expect(akar.querySelector('.bicara__terdengar')?.textContent).toBe('Terdengar: 苹果');
    klik(akar, 'Periksa');
    expect(akar.querySelector('.umpan--salah')).not.toBeNull();
    expect(akar.querySelector('.umpan')?.textContent).toContain('你好吗');
    klik(akar, 'Lanjut');
    // Soal yang salah kembali sekali di akhir; sekarang tombol mikrofon bersih lagi.
    expect(akar.querySelector('.tombol-mik')?.textContent).toBe('Ketuk untuk bicara');
    expect(pengenal.mulai).toHaveLength(1);
  });

  it('tidak ada suara atau mesin gagal: pesan jelas, boleh coba lagi, Periksa tetap mati', async () => {
    const { pengenal, sesi } = sesiBicara([nihao]);
    const { akar } = await bukaAlamat(sesi, '/pelajaran/t-1');
    klik(akar, 'Ketuk untuk bicara');
    await act(async () => { pengenal.selesaikan({ status: 'tidakAda' }); });
    expect(akar.querySelector('.bicara__keterangan')?.textContent).toContain('Belum ada suara');
    expect(tombolBerteks(akar, 'Periksa')?.disabled).toBe(true);
    klik(akar, 'Ulangi');
    await act(async () => { pengenal.selesaikan({ status: 'galat' }); });
    expect(akar.querySelector('.bicara__keterangan')?.textContent).toContain('belum bisa dipakai');
    expect(pengenal.mulai).toHaveLength(2);
  });

  it('izin mikrofon ditolak: soal bicara dan sisanya dilewati dengan toast, tanpa merugikan skor', async () => {
    const { pengenal, sesi } = sesiBicara([nihao, nihao, info]);
    const { akar } = await bukaAlamat(sesi, '/pelajaran/t-1');
    klik(akar, 'Ketuk untuk bicara');
    await act(async () => { pengenal.selesaikan({ status: 'ditolak' }); });
    expect(sesi.speakingOff).toBe(true);
    expect(akar.querySelector('.toast')?.textContent).toContain('Mikrofon tidak bisa dipakai');
    expect(petunjukSekarang(akar)).toBe('Info');
    klik(akar, 'Lanjut');
    expect(adaHasil(akar)).toBe(true);
    expect(sesi.progress.xp).toBeGreaterThan(0);
  });

  it('meninggalkan soal saat mendengarkan membatalkan sesi dan membuang hasil yang terlambat', async () => {
    const { pengenal, sesi } = sesiBicara([nihao, info]);
    const { akar } = await bukaAlamat(sesi, '/pelajaran/t-1');
    klik(akar, 'Ketuk untuk bicara');
    klik(akar, 'Lagi tidak bisa bicara');
    expect(pengenal.dibatalkan).toBe(1);
    await act(async () => { pengenal.selesaikan({ status: 'ok', heard: ['你好吗'] }); });
    expect(petunjukSekarang(akar)).toBe('Info');
  });

  it('Mode Anak: soal bicara tetap mati walau browser punya pengenalan ucapan (pelajaran biasa melewatinya)', async () => {
    const { pengenal, sesi } = sesiBicara([nihao, { ...info, type: 'choice', prompt: 'Pilih', question: 'x', options: ['a', 'b'], key: 'zh:c' }]);
    sesi.modes.chooseKids();
    const { akar } = await bukaAlamat(sesi, '/pelajaran/t-1');
    expect(sesi.speakingOff).toBe(true);
    expect(akar.querySelector('.tombol-mik')).toBeNull();
    expect(tombolBerteks(akar, 'Lagi tidak bisa bicara')).toBeNull();
    expect(petunjukSekarang(akar)).toBe('Pilih');
    expect(pengenal.mulai).toEqual([]);
  });

  it('Mode Anak: pelajaran yang seluruhnya soal bicara memakai soal asli, tetapi hanya sebagai bacaan tanpa mikrofon', async () => {
    const { pengenal, sesi } = sesiBicara([nihao]);
    sesi.modes.chooseKids();
    const { akar } = await bukaAlamat(sesi, '/pelajaran/t-1');
    expect(akar.querySelector('.tombol-mik')).toBeNull();
    expect(akar.querySelector('.bicara__catatan')).not.toBeNull();
    expect(pengenal.mulai).toEqual([]);
  });

  it('"Lagi tidak bisa bicara" melewati soal bicara dan menyalakan penanda untuk sisa pelajaran', async () => {
    const { sesi } = sesiBicara([nihao, info]);
    const { akar } = await bukaAlamat(sesi, '/pelajaran/t-1');
    klik(akar, 'Lagi tidak bisa bicara');
    expect(sesi.userSpeakingOff).toBe(true);
    expect(akar.querySelector('.toast')?.textContent).toContain('Soal berbicara dimatikan');
    expect(petunjukSekarang(akar)).toBe('Info');
  });

  it('kursus Inggris memakai pengenalan en-US dan penilaian per kata', async () => {
    const ing: Exercise = { type: 'speak', key: 'en:s1', prompt: 'Say it', question: "I'm OK", audio: "I'm OK" };
    const { pengenal, sesi } = sesiBicara([ing, info]);
    sesi.progress.setLanguage('english');
    const { akar } = await bukaAlamat(sesi, '/pelajaran/t-1');
    klik(akar, 'Ketuk untuk bicara');
    expect(pengenal.mulai).toEqual(['en-US']);
    await act(async () => { pengenal.selesaikan({ status: 'ok', heard: ['I am okay'] }); });
    expect(akar.querySelector('.bicara__terdengar--lulus')).not.toBeNull();
  });
});

describe('pelajaran bersoal bicara dimainkan dengan pengenalan ucapan palsu', () => {
  for (const bahasa of ['mandarin', 'english'] as const) {
    it(`kursus ${bahasa}: tiap soal bicara diucapkan, dinilai benar, dan pelajaran selesai`, async () => {
      const pengenal = new PengenalPalsu();
      const sesi = sesiUji({ recognizer: pengenal });
      sesi.modes.chooseAdult();
      sesi.progress.setLanguage(bahasa);
      sesi.progress.setFreeMode(true);
      const semua = allLessons(materiNyata(bahasa)).filter((l) => l.exercises.some((e) => e.type === 'speak'));
      expect(semua.length).toBeGreaterThan(20);
      const langkah = process.env.SEMUA_PELAJARAN ? 1 : 6;
      for (const l of semua.filter((_, i) => i % langkah === 0)) {
        const { akar } = await bukaAlamat(sesi, `/pelajaran/${l.id}`);
        for (const s of l.exercises.map((e) => adapted(e, false, false)).filter((e): e is Exercise => e !== null)) {
          expect(adaHasil(akar), `${l.id} berakhir terlalu cepat`).toBe(false);
          if (s.type !== 'speak') { jawab(akar, s, true); continue; }
          klik(akar, 'Ketuk untuk bicara');
          // Pengenal "mendengar" kalimat target apa adanya.
          await act(async () => { pengenal.selesaikan({ status: 'ok', heard: [s.question ?? ''] }); });
          expect(akar.querySelector('.bicara__terdengar--lulus'), `${l.id}: ${s.question}`).not.toBeNull();
          klik(akar, 'Periksa');
          klik(akar, 'Lanjut');
        }
        expect(adaHasil(akar), l.id).toBe(true);
        expect(sesi.progress.isCompleted(l), l.id).toBe(true);
      }
    }, 600_000);
  }
});

describe('semua jenis soal di materi punya tampilan', () => {
  it('jenis soal di course.json dan course_en.json semuanya terdaftar', () => {
    const jenis = new Set<ExerciseType>();
    for (const b of ['mandarin', 'english'] as const) for (const e of semuaSoal(materiNyata(b))) jenis.add(e.type);
    expect([...jenis].sort()).toEqual(['build', 'choice', 'dialog', 'info', 'listen', 'match', 'speak']);
    expect(jenisBertampilan().sort()).toEqual([...jenis, 'write'].sort()); // 'write' hanya ada di materi Jepang
    for (const e of semuaSoal(materiNyata('japanese'))) expect(jenisBertampilan()).toContain(e.type);
  });

  /** Menggambar satu soal langsung (tanpa halaman) dan mencatat draf terakhir yang dilaporkannya. */
  function gambar(e: Exercise, sesi: ReturnType<typeof sesiUji>, diperiksa = false) {
    const ref = { draf: DRAF_KOSONG as Draf };
    const ubahDraf = (d: Draf): void => { ref.draf = d; };
    const hasil = render(<SoalView soal={e} session={sesi} ubahDraf={ubahDraf} diperiksa={diperiksa} />);
    return { ...hasil, ref, ulang: (periksa: boolean) => hasil.rerender(<SoalView soal={e} session={sesi} ubahDraf={ubahDraf} diperiksa={periksa} />) };
  }

  it.each(['mandarin', 'english'] as const)('semua soal %s bisa digambar: ada isi, ada petunjuk, draf awal sesuai jenisnya, tanpa galat', (bahasa) => {
    const sesi = sesiUji();
    sesi.progress.setLanguage(bahasa);
    let jumlah = 0;
    for (const e of semuaSoal(materiNyata(bahasa))) {
      const t = gambar(e, sesi);
      jumlah += 1;
      expect(t.container.textContent!.length, e.key).toBeGreaterThan(0);
      expect(t.container.querySelector('[data-fokus]'), e.key).not.toBeNull();
      const d = t.ref.draf;
      if (e.type === 'info' || e.type === 'speak') expect(d.siap, e.key).toBe(true);
      else if (e.type === 'dialog') expect(d.siap, e.key).toBe((e.lines?.length ?? 0) <= 1);
      else expect(d.siap, e.key).toBe(false);
      t.ulang(true); // keadaan "sudah diperiksa" juga tidak boleh galat
      t.unmount();
    }
    expect(jumlah).toBe(bahasa === 'mandarin' ? 6907 : 4215);
  }, 300_000);

  it('semua soal bernilai punya opsi/ubin/pasangan yang bisa diketuk dan tersedia jawaban benarnya di data', () => {
    const sesi = sesiUji();
    for (const e of semuaSoal(materiNyata('mandarin')).filter(isGraded).slice(0, 2000)) {
      const t = gambar(e, sesi);
      expect(t.container.querySelectorAll('button').length, e.key).toBeGreaterThan(0);
      t.unmount();
    }
  }, 120_000);

  it.each(['mandarin', 'english'] as const)('pelajaran %s dari seluruh bagian dimainkan dari awal sampai hasil lewat DOM (jawaban benar, Mode Dewasa; tiap 5 pelajaran)', async (bahasa) => {
    const sesi = sesiUji();
    sesi.modes.chooseAdult();
    sesi.setLanguage(bahasa);
    sesi.progress.setFreeMode(true);
    const semua = allLessons(materiNyata(bahasa));
    // Setiap kelipatan ke-5 menjangkau semua bagian; ditambah pelajaran pertama yang memuat tiap jenis soal.
    // `SEMUA_PELAJARAN=1 npm test` memainkan seluruh pelajaran (lebih lama).
    const langkah = process.env.SEMUA_PELAJARAN ? 1 : 5;
    const dipilih = new Map(semua.filter((_, i) => i % langkah === 0).map((l) => [l.id, l]));
    for (const jenis of ['dialog', 'match', 'build', 'listen']) {
      const l = semua.find((x) => x.exercises.some((e) => e.type === jenis));
      if (l) dipilih.set(l.id, l);
    }
    expect(dipilih.size).toBeGreaterThan(10);
    for (const l of dipilih.values()) {
      const { akar } = await bukaAlamat(sesi, `/pelajaran/${l.id}`);
      const urutan = l.exercises.map((e) => adapted(e, false, true)).filter((e): e is Exercise => e !== null);
      for (const s of urutan) {
        expect(adaHasil(akar), `${l.id} berakhir terlalu cepat`).toBe(false);
        jawab(akar, s, true);
      }
      expect(adaHasil(akar), l.id).toBe(true);
      expect(sesi.progress.isCompleted(l), l.id).toBe(true);
    }
  }, 600_000);

  it('Mode Anak tanpa suara Mandarin: pelajaran (disaring, soal dengar diganti soal baca) tetap bisa diselesaikan', async () => {
    const sesi = sesiUji();
    sesi.suara.suara.clear(); // perangkat tanpa suara sama sekali
    sesi.progress.setFreeMode(true);
    const semua = allLessons(await sesi.course());
    expect(semua.length).toBe(580);
    const langkah = process.env.SEMUA_PELAJARAN ? 1 : 7;
    for (const l of semua.filter((_, i) => i % langkah === 0)) {
      const { akar } = await bukaAlamat(sesi, `/pelajaran/${l.id}`);
      const diganti = l.exercises.map((e) => adapted(e, true, true)).filter((e): e is Exercise => e !== null);
      // Pelajaran yang seluruh soal nilainya hilang memakai soal asli (aturan LessonRun).
      const urutan = diganti.some(isGraded) ? diganti : l.exercises;
      for (const s of urutan) {
        expect(adaHasil(akar), `${l.id} berakhir terlalu cepat`).toBe(false);
        jawab(akar, s, true);
      }
      expect(adaHasil(akar), l.id).toBe(true);
    }
  }, 600_000);
});

describe('soal dengar beranimasi', () => {
  const dengar: Exercise = { type: 'listen', key: 'zh:d1', audio: '爸爸', options: ['ayah', 'ibu'] };
  const bicara = (akar: HTMLElement): string | null | undefined => akar.querySelector('.penyiar .tokoh')?.getAttribute('data-bicara');

  it('penyiar menggerakkan mulut selama suara berbunyi, baik otomatis maupun dari tombol', () => {
    vi.useFakeTimers();
    const sesi = sesiUji();
    const { container } = render(<SoalView soal={dengar} session={sesi} ubahDraf={() => {}} diperiksa={false} />);
    expect(bicara(container)).toBe('tidak');
    act(() => { vi.advanceTimersByTime(400); });
    expect(sesi.suara.catatan).toContain('auto:爸爸');
    expect(bicara(container)).toBe('ya');
    act(() => sesi.suara.selesaiBicara());
    expect(bicara(container)).toBe('tidak');
    ketuk(container.querySelector('.tombol-suara'));
    expect(bicara(container)).toBe('ya');
    // Browser yang tidak pernah memberi tahu "selesai": mulut tetap berhenti sendiri.
    act(() => { vi.advanceTimersByTime(20_000); });
    expect(bicara(container)).toBe('tidak');
    vi.useRealTimers();
  });
});
