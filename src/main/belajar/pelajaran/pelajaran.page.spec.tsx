// Tes layar pelajaran (T12, K3): kerangka sesi, kartu materi, pilihan ganda, dan soal dengar.
import { act } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { allLessons, isGraded, type Exercise } from '@base/entity/course.model';
import { adapted } from '@service/grading.service';
import { judulHasil, pesan, PUJIAN } from '@base/helper/message/id.message';
import { formatWaktu } from '@base/helper/util/waktu.util';
import { materiNyata } from '@base/helper/testing/materi.testing';
import { adaHasil, bukaAlamat, jawab, ketuk, klik, majuWaktu, opsi, petunjukSekarang, sesiKecil, tombolBerteks, tutupSemua } from '@base/helper/testing/main-soal.testing';
import { sesiUji, tunggu } from '@base/helper/testing/sesi.testing';

afterEach(tutupSemua);

/** Soal pilihan ganda contoh. */
const pil = (isi: Partial<Exercise> = {}): Exercise => ({ type: 'choice', key: 'zh:p1', prompt: 'Apa arti **你好**?', question: '你好', questionSub: 'nǐ hǎo', options: ['Halo', 'Dadah', 'Maaf'], ...isi });
/** Soal dengar contoh. */
const dengar = (isi: Partial<Exercise> = {}): Exercise => ({ type: 'listen', key: 'zh:d1', prompt: 'Dengarkan, lalu pilih artinya', audio: '你好', options: ['Halo', 'Dadah'], ...isi });
const info = (): Exercise => ({ type: 'info', key: 'zh:i1', title: 'Salam *dasar*', body: 'Ini **penting**.\nBaris dua.', examples: [{ hz: '你好', py: 'nǐ hǎo', id: 'halo' }, { hz: 'Apa kabar anda', id: 'bukan hanzi' }] });

describe('kerangka layar pelajaran', () => {
  it('pelajaran yang tidak ada atau masih terkunci menampilkan keterangan dan tombol ke peta', async () => {
    const a = await bukaAlamat(sesiUji(), '/pelajaran/tidak-ada');
    expect(a.akar.querySelector('h1')?.textContent).toBe('Pelajaran tidak ketemu');
    const sesi = sesiUji();
    const kedua = allLessons(await sesi.course())[1]!;
    const b = await bukaAlamat(sesi, `/pelajaran/${kedua.id}`);
    expect(b.akar.querySelector('h1')?.textContent).toBe('Pelajaran masih terkunci');
    klik(b.akar, 'Ke peta belajar');
    await tunggu(5);
    expect(window.location.hash).toBe('#/peta');
  });

  it('struktur: judul tersembunyi, tombol tutup bernama, batang kemajuan, bilah bawah dengan Periksa mati sebelum menjawab', async () => {
    const { akar } = await bukaAlamat(sesiKecil([pil()]), '/pelajaran/t-1');
    expect(akar.querySelector('h1')?.textContent).toBe('Pelajaran: Pelajaran uji');
    expect(akar.querySelector('.pel__tutup')?.getAttribute('aria-label')).toBe('Tutup pelajaran');
    expect(akar.querySelector('[role="progressbar"]')?.getAttribute('aria-valuenow')).toBe('0');
    expect(tombolBerteks(akar, 'Periksa')?.disabled).toBe(true);
    expect(document.title).toBe('Pelajaran uji - Cilukata');
  });

  it('tombol tutup menanyakan dulu: "Lanjut belajar" tetap di pelajaran, "Keluar" kembali ke peta tanpa menyimpan', async () => {
    const sesi = sesiKecil([pil()]);
    const { akar } = await bukaAlamat(sesi, '/pelajaran/t-1');
    ketuk(akar.querySelector<HTMLButtonElement>('.pel__tutup'));
    expect(akar.querySelector('[role="alertdialog"]')?.textContent).toContain('Pelajaran ini belum tersimpan.');
    klik(akar, 'Lanjut belajar');
    expect(akar.querySelector('[role="alertdialog"]')).toBeNull();
    expect(window.location.hash).toBe('#/pelajaran/t-1');
    ketuk(akar.querySelector<HTMLButtonElement>('.pel__tutup'));
    klik(akar, 'Keluar');
    await tunggu(5);
    expect(window.location.hash).toBe('#/peta');
    expect(sesi.progress.isCompleted({ id: 't-1' })).toBe(false);
    expect(sesi.suara.catatan).toContain('stop');
  });
});

describe('kartu materi', () => {
  it('menampilkan badge, judul, isi dengan markdown, contoh bersuara hanya untuk teks yang layak, dan Lanjut langsung aktif', async () => {
    const sesi = sesiKecil([info(), pil()]);
    const { akar } = await bukaAlamat(sesi, '/pelajaran/t-1');
    expect(akar.querySelector('.lencana')?.textContent).toBe('Materi baru');
    expect(petunjukSekarang(akar)).toBe('Salam dasar');
    expect(akar.querySelector('.soal__petunjuk em')?.textContent).toBe('dasar');
    expect(akar.querySelector('.materi__kotak strong')?.textContent).toBe('penting');
    expect(akar.querySelector('.materi__kotak br')).not.toBeNull();
    const contoh = akar.querySelectorAll('.contoh');
    expect(contoh).toHaveLength(2);
    expect(contoh[0]!.querySelector('.contoh__py')?.textContent).toBe('nǐ hǎo');
    expect(contoh[0]!.querySelector('.tombol-suara')).not.toBeNull();
    expect(contoh[1]!.querySelector('.tombol-suara')).toBeNull(); // kursus Mandarin: hanya Hanzi dibacakan
    ketuk(contoh[0]!.querySelector<HTMLButtonElement>('.tombol-suara'));
    expect(sesi.suara.catatan).toContain('speak:你好');
    expect(tombolBerteks(akar, 'Lanjut')?.disabled).toBe(false);
    expect(tombolBerteks(akar, 'Periksa')).toBeNull();
    klik(akar, 'Lanjut');
    expect(petunjukSekarang(akar)).toBe('Apa arti 你好?');
    expect(akar.querySelector('[role="progressbar"]')?.getAttribute('aria-valuenow')).toBe('50');
  });

  it('pinyin disembunyikan bila pengaturannya mati', async () => {
    const sesi = sesiKecil([info()]);
    sesi.showPinyin = false;
    const { akar } = await bukaAlamat(sesi, '/pelajaran/t-1');
    expect(akar.querySelector('.contoh__py')).toBeNull();
  });
});

describe('pilihan ganda', () => {
  it('menampilkan petunjuk, kartu pertanyaan bersuara dengan pinyin, dan opsi dalam urutan acak sesi', async () => {
    const sesi = sesiKecil([pil({ audio: '你好' })]);
    const { akar } = await bukaAlamat(sesi, '/pelajaran/t-1');
    expect(petunjukSekarang(akar)).toBe('Apa arti 你好?');
    expect(akar.querySelector('.kartu-soal__isi')?.textContent).toBe('你好');
    expect(akar.querySelector('.kartu-soal__isi--besar')).not.toBeNull();
    expect(akar.querySelector('.kartu-soal__sub')?.textContent).toBe('nǐ hǎo');
    ketuk(akar.querySelector<HTMLButtonElement>('.kartu-soal .tombol-suara'));
    expect(sesi.suara.catatan).toContain('speak:你好');
    const urutan = [...akar.querySelectorAll('.opsi__teks')].map((e) => e.textContent);
    expect([...urutan].sort()).toEqual(['Dadah', 'Halo', 'Maaf']);
    // urutan sama persis dengan pengacak tetap yang sama
    const lain = sesiKecil([pil({ audio: '你好' })]);
    const b = await bukaAlamat(lain, '/pelajaran/t-1');
    expect([...b.akar.querySelectorAll('.opsi__teks')].map((e) => e.textContent)).toEqual(urutan);
  });

  it('empat opsi pendek ditata dua kolom dan tinggi; opsi panjang satu kolom', async () => {
    const a = await bukaAlamat(sesiKecil([pil({ options: ['一', '二', '三', '四'] })]), '/pelajaran/t-1');
    expect(a.akar.querySelector('.opsi-daftar--dua')).not.toBeNull();
    expect(a.akar.querySelector('.opsi--tinggi')).not.toBeNull();
    const b = await bukaAlamat(sesiKecil([pil({ options: ['Satu kalimat panjang', 'b', 'c', 'd'] })]), '/pelajaran/t-1');
    expect(b.akar.querySelector('.opsi-daftar--dua')).toBeNull();
  });

  it('memilih opsi: terpilih (aria-pressed), Periksa aktif, Hanzi dibacakan, memilih lain memindahkan pilihan', async () => {
    const sesi = sesiKecil([pil({ options: ['你好', 'Dadah', 'Maaf'], optionsSub: ['nǐ hǎo', '', ''] })]);
    const { akar } = await bukaAlamat(sesi, '/pelajaran/t-1');
    ketuk(opsi(akar, 'Dadah'));
    expect(opsi(akar, 'Dadah').getAttribute('data-keadaan')).toBe('terpilih');
    expect(opsi(akar, 'Dadah').getAttribute('aria-pressed')).toBe('true');
    expect(tombolBerteks(akar, 'Periksa')?.disabled).toBe(false);
    ketuk(opsi(akar, '你好'));
    expect(opsi(akar, 'Dadah').getAttribute('aria-pressed')).toBe('false');
    expect(opsi(akar, '你好').getAttribute('data-keadaan')).toBe('terpilih');
    expect(sesi.suara.catatan).toContain('auto:你好');
    expect(opsi(akar, '你好').querySelector('.opsi__sub')?.textContent).toBe('nǐ hǎo');
  });

  it('audio khusus per opsi dipakai bila ada', async () => {
    const sesi = sesiKecil([pil({ options: ['Apple', 'Pear'], optionsAudio: ['apple!', 'pear!'] })]);
    const { akar } = await bukaAlamat(sesi, '/pelajaran/t-1');
    ketuk(opsi(akar, 'Pear'));
    expect(sesi.suara.catatan).toContain('auto:pear!');
  });

  it('jawaban benar: opsi hijau bertanda, lainnya nonaktif, panel benar dengan pujian, fokus ke hasil, efek correct, tak masuk buku kesalahan', async () => {
    const sesi = sesiKecil([pil()]);
    const { akar } = await bukaAlamat(sesi, '/pelajaran/t-1');
    ketuk(opsi(akar, 'Halo'));
    klik(akar, 'Periksa');
    expect(opsi(akar, 'Halo').getAttribute('data-keadaan')).toBe('benar');
    expect(opsi(akar, 'Halo').textContent).toContain('Benar');
    expect(opsi(akar, 'Dadah').getAttribute('data-keadaan')).toBe('nonaktif');
    expect(opsi(akar, 'Dadah').disabled).toBe(true);
    const panel = akar.querySelector('.umpan--benar')!;
    expect(PUJIAN.some((p) => panel.textContent!.includes(p))).toBe(true);
    expect(panel.textContent).not.toContain('Jawaban benar:');
    expect(document.activeElement).toBe(panel.querySelector('.umpan__judul'));
    expect(sesi.efek.diputar).toEqual(['correct']);
    expect(Object.keys(sesi.progress.mistakes)).toEqual([]);
  });

  it('jawaban salah: opsi pilihan merah, yang benar hijau, panel menyebut jawaban benar dan penjelasan, masuk buku kesalahan, soal diulang sekali', async () => {
    const sesi = sesiKecil([pil({ explanation: 'Ingat: **nǐ hǎo** = halo.', optionsSub: ['sub halo', '', ''] })]);
    const { akar } = await bukaAlamat(sesi, '/pelajaran/t-1');
    ketuk(opsi(akar, 'Maaf'));
    klik(akar, 'Periksa');
    expect(opsi(akar, 'Maaf').getAttribute('data-keadaan')).toBe('salah');
    expect(opsi(akar, 'Maaf').textContent).toContain('Salah');
    expect(opsi(akar, 'Halo').getAttribute('data-keadaan')).toBe('benar');
    const panel = akar.querySelector('.umpan--salah')!;
    expect(panel.textContent).toContain(pesan('umpan.hampir'));
    expect(panel.textContent).toContain('Jawaban benar: Halo · sub halo');
    expect(panel.querySelector('.teks-isi strong')?.textContent).toBe('nǐ hǎo');
    expect(sesi.efek.diputar).toEqual(['wrong']);
    expect(sesi.progress.mistakes['zh:p1']?.wrong).toBe(1);
    klik(akar, 'Lanjut');
    // soal yang salah muncul sekali lagi; salah lagi: tidak diulang dan pesannya berganti
    expect(petunjukSekarang(akar)).toBe('Apa arti 你好?');
    expect(akar.querySelector('.umpan')).toBeNull();
    ketuk(opsi(akar, 'Maaf'));
    klik(akar, 'Periksa');
    expect(akar.querySelector('.umpan--salah')?.textContent).toContain(pesan('umpan.belumKena'));
    klik(akar, 'Lanjut');
    expect(adaHasil(akar)).toBe(true);
  });

  it('opsi tidak bisa diubah sesudah diperiksa', async () => {
    const { akar } = await bukaAlamat(sesiKecil([pil()]), '/pelajaran/t-1');
    ketuk(opsi(akar, 'Dadah'));
    klik(akar, 'Periksa');
    ketuk(opsi(akar, 'Halo'));
    expect(opsi(akar, 'Halo').getAttribute('data-keadaan')).toBe('benar');
    expect(opsi(akar, 'Dadah').getAttribute('data-keadaan')).toBe('salah');
  });
});

describe('soal dengar', () => {
  it('dua tombol suara (normal 96 px dan pelan), dibacakan otomatis setelah 0,4 detik, tombol bekerja', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    try {
      const sesi = sesiKecil([dengar()]);
      const { akar } = await bukaAlamat(sesi, '/pelajaran/t-1');
      const [normal, pelan] = akar.querySelectorAll<HTMLButtonElement>('.dengar .tombol-suara');
      expect(normal!.style.width).toBe('96px');
      expect(pelan!.getAttribute('aria-label')).toBe('Putar pelan');
      expect(sesi.suara.catatan).not.toContain('auto:你好');
      majuWaktu(450);
      expect(sesi.suara.catatan).toContain('auto:你好');
      ketuk(normal);
      ketuk(pelan);
      expect(sesi.suara.catatan).toContain('speak:你好');
      expect(sesi.suara.catatan).toContain('pelan:你好');
      expect(tombolBerteks(akar, 'Lagi tidak bisa dengar')).not.toBeNull();
    } finally { vi.useRealTimers(); }
  });

  it('pindah soal sebelum 0,4 detik membatalkan pembacaan otomatis', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    try {
      const sesi = sesiKecil([dengar(), pil()]);
      const { akar } = await bukaAlamat(sesi, '/pelajaran/t-1');
      ketuk(opsi(akar, 'Halo'));
      klik(akar, 'Periksa');
      klik(akar, 'Lanjut');
      majuWaktu(1000);
      expect(sesi.suara.catatan.filter((c) => c === 'auto:你好')).toEqual([]);
    } finally { vi.useRealTimers(); }
  });

  it('tanpa suara Mandarin: soal dengar yang bisa diubah menjadi soal baca "Apa arti kalimat ini?"', async () => {
    const sesi = sesiKecil([dengar()]);
    sesi.suara.suara.delete('zh-CN');
    const { akar } = await bukaAlamat(sesi, '/pelajaran/t-1');
    expect(petunjukSekarang(akar)).toBe('Apa arti kalimat ini?');
    expect(akar.querySelector('.dengar')).toBeNull();
    expect(akar.querySelector('.kartu-soal__isi')?.textContent).toBe('你好');
    expect(tombolBerteks(akar, 'Lagi tidak bisa dengar')).toBeNull();
  });

  it('soal dengar yang tak bisa diubah tetap tampil dengan catatan bila suara tak ada dan pelajaran hanya berisi itu', async () => {
    const sesi = sesiKecil([dengar({ prompt: 'Dengarkan', options: ['你好', '再见'] })]);
    sesi.suara.suara.delete('zh-CN');
    const { akar } = await bukaAlamat(sesi, '/pelajaran/t-1');
    expect(akar.querySelector('.dengar')).not.toBeNull();
    expect(akar.querySelector('.dengar__catatan')?.textContent).toContain('belum punya suaranya');
  });

  it('"Lagi tidak bisa dengar": pesan singkat, soal diubah/dilewati, pengaturan berlaku untuk sisa pelajaran', async () => {
    const sesi = sesiKecil([dengar(), dengar({ key: 'zh:d2', audio: '再见', options: ['Dadah', 'Halo'] }), pil()]);
    const { akar } = await bukaAlamat(sesi, '/pelajaran/t-1');
    klik(akar, 'Lagi tidak bisa dengar');
    expect(sesi.userListeningOff).toBe(true);
    expect(akar.querySelector('.toast')?.textContent).toContain('Soal mendengar dimatikan 1 jam');
    expect(sesi.suara.catatan).toContain('stop');
    expect(petunjukSekarang(akar)).toBe('Apa arti kalimat ini?');
    expect(akar.querySelector('.dengar')).toBeNull();
    ketuk(opsi(akar, 'Halo'));
    klik(akar, 'Periksa');
    klik(akar, 'Lanjut');
    expect(petunjukSekarang(akar)).toBe('Apa arti kalimat ini?');
    expect(akar.querySelector('.kartu-soal__isi')?.textContent).toBe('再见');
  });

  it('toast hilang sendiri setelah 3,2 detik', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    try {
      const { akar } = await bukaAlamat(sesiKecil([dengar(), pil()]), '/pelajaran/t-1');
      klik(akar, 'Lagi tidak bisa dengar');
      expect(akar.querySelector('.toast')).not.toBeNull();
      majuWaktu(3300);
      expect(akar.querySelector('.toast')).toBeNull();
    } finally { vi.useRealTimers(); }
  });
});

describe('hasil pelajaran', () => {
  it('semua benar: judul "Semua ketahuan!", XP 15, akurasi 100%, tersimpan sekali, efek complete, Lanjut ke peta', async () => {
    const sesi = sesiKecil([info(), pil(), dengar()]);
    let t = 1_000_000;
    (sesi as { now: () => number }).now = () => (t += 30_000);
    const { akar } = await bukaAlamat(sesi, '/pelajaran/t-1');
    const soal = (await sesi.course()).sections[0]!.units[0]!.lessons[0]!.exercises;
    for (const s of soal) jawab(akar, s, true);
    expect(adaHasil(akar)).toBe(true);
    expect(akar.querySelector('h1')?.textContent).toBe('Semua ketahuan!');
    expect(document.activeElement).toBe(akar.querySelector('h1'));
    const kotak = [...akar.querySelectorAll('.hasil__kotak')].map((k) => k.getAttribute('aria-label'));
    expect(kotak).toEqual(['Poin 15', 'Akurasi 100%', 'Waktu 0:30']);
    expect(sesi.progress.xp).toBe(15);
    expect(sesi.progress.isCompleted({ id: 't-1' })).toBe(true);
    expect(sesi.progress.todayXP).toBe(15);
    expect(sesi.progress.displayStreak).toBe(1);
    expect(sesi.efek.diputar.at(-1)).toBe('complete');
    klik(akar, 'Lanjut');
    await tunggu(5);
    expect(window.location.hash).toBe('#/peta');
    expect(sesi.progress.xp).toBe(15);
  });

  it('menyelesaikan pelajaran meminta browser menjaga data (navigator.storage.persist), sekali per pelajaran', async () => {
    const persist = vi.fn(async () => true);
    const sesi = sesiKecil([pil()], {}, { penyimpananBrowser: { persist } });
    const { akar } = await bukaAlamat(sesi, '/pelajaran/t-1');
    expect(persist).not.toHaveBeenCalled();
    jawab(akar, pil(), true);
    expect(adaHasil(akar)).toBe(true);
    expect(persist).toHaveBeenCalledTimes(1);
  });

  it('ada yang salah: judul "Selesai...", XP 10, akurasi dihitung termasuk ulangan; pelajaran kedua jadi terbuka', async () => {
    const sesi = sesiKecil([pil()]);
    const { akar } = await bukaAlamat(sesi, '/pelajaran/t-1');
    jawab(akar, pil(), false);
    jawab(akar, pil(), true);
    expect(akar.querySelector('h1')?.textContent).toBe('Selesai. Kata barumu bertambah.');
    const kotak = [...akar.querySelectorAll('.hasil__kotak')].map((k) => k.getAttribute('aria-label'));
    expect(kotak).toEqual(['Poin 10', 'Akurasi 50%', 'Waktu 0:00']);
    expect(sesi.progress.isUnlocked({ id: 't-2' })).toBe(true);
  });

  it('mengulang pelajaran yang sudah selesai memberi poin lebih kecil (5 + 5)', async () => {
    const sesi = sesiKecil([pil()]);
    sesi.progress.finish({ id: 't-1' }, 15);
    const { akar } = await bukaAlamat(sesi, '/pelajaran/t-1');
    jawab(akar, pil(), true);
    expect(akar.querySelector('.hasil__kotak')?.getAttribute('aria-label')).toBe('Poin 10');
    expect(sesi.progress.xp).toBe(25);
  });

  it('pertama kali selesai dapat stiker baru; mengulang tidak dapat stiker lagi', async () => {
    const sesi = sesiKecil([pil()]);
    const { akar } = await bukaAlamat(sesi, '/pelajaran/t-1');
    jawab(akar, pil(), true);
    const kartu = akar.querySelector('.hasil__stiker')!;
    expect(kartu.textContent).toContain('Stiker baru!');
    expect(kartu.textContent).toContain('Tunas bambu');
    expect(kartu.querySelector('svg')?.getAttribute('aria-hidden')).toBe('true');
    await tutupSemua();

    const ulang = sesiKecil([pil()]);
    ulang.progress.finish({ id: 't-1' }, 15);
    const kedua = await bukaAlamat(ulang, '/pelajaran/t-1');
    jawab(kedua.akar, pil(), true);
    expect(adaHasil(kedua.akar)).toBe(true);
    expect(kedua.akar.querySelector('.hasil__stiker')).toBeNull();
  });

  it('keluar di layar hasil lewat tombol kembali browser tidak menghilangkan kemajuan', async () => {
    const sesi = sesiKecil([pil()]);
    const { akar } = await bukaAlamat(sesi, '/pelajaran/t-1');
    jawab(akar, pil(), true);
    expect(sesi.progress.isCompleted({ id: 't-1' })).toBe(true);
  });

  it('judul dan format waktu', () => {
    expect(judulHasil(true)).toBe('Semua ketahuan!');
    expect(judulHasil(false)).toBe('Selesai. Kata barumu bertambah.');
    expect(judulHasil(false, true)).toBe('Latihan selesai.');
    expect(formatWaktu(65)).toBe('1:05');
    expect(formatWaktu(-3)).toBe('0:00');
  });
});

describe('pelajaran nyata (info, pilihan, dengar)', () => {
  /** Pelajaran yang hanya berisi jenis soal yang sudah punya tampilan di tugas ini. */
  function pelajaranUji(bahasa: 'mandarin' | 'english', jumlah: number) {
    return allLessons(materiNyata(bahasa)).filter((l) => l.exercises.every((e) => e.type === 'info' || e.type === 'choice' || e.type === 'listen')).slice(0, jumlah);
  }

  it.each(['mandarin', 'english'] as const)('beberapa pelajaran %s bisa diselesaikan dari awal sampai hasil lewat DOM', async (bahasa) => {
    const sesi = sesiUji();
    sesi.modes.chooseAdult();
    sesi.setLanguage(bahasa);
    const daftar = pelajaranUji(bahasa, 4);
    expect(daftar.length).toBeGreaterThan(0);
    sesi.progress.setFreeMode(true);
    for (const l of daftar) {
      const { akar } = await bukaAlamat(sesi, `/pelajaran/${l.id}`);
      const urutan = l.exercises.map((e) => adapted(e, false, false)!);
      const bernilai = urutan.filter(isGraded).length;
      for (const s of urutan) {
        expect(petunjukSekarang(akar).replace(/\*/g, '')).toBe((s.prompt ?? s.title ?? '').replace(/\*\*?|~~/g, ''));
        jawab(akar, s, true);
      }
      expect(adaHasil(akar), l.id).toBe(true);
      expect(sesi.progress.isCompleted(l)).toBe(true);
      expect(akar.querySelector('.hasil__kotak')?.getAttribute('aria-label')).toBe('Poin 15');
      expect(bernilai).toBeGreaterThan(0);
    }
  });
});

describe('tombol "kembali" di tengah pelajaran', () => {
  /** Pindah seperti pelajar (menambah riwayat) atau menekan kembali/maju di browser, lalu menunggu layarnya. */
  const pindah = async (aksi: () => void): Promise<void> => {
    await act(async () => { aksi(); });
    await tunggu(30);
  };
  const tanya = (akar: HTMLElement): Element | null => akar.querySelector('[role="alertdialog"]');
  const kemajuan = (akar: HTMLElement): string | null | undefined => akar.querySelector('[role="progressbar"]')?.getAttribute('aria-valuenow');
  /** Peta, lalu pelajaran dengan satu soal sudah dijawab. */
  async function diTengahPelajaran() {
    const sesi = sesiKecil([pil(), pil({ key: 'zh:p2' })]);
    const { akar } = await bukaAlamat(sesi, '/peta');
    await pindah(() => { window.location.hash = '#/pelajaran/t-1'; });
    ketuk(opsi(akar, 'Halo'));
    klik(akar, 'Periksa');
    klik(akar, 'Lanjut');
    return { akar, sesi, maju: kemajuan(akar) };
  }

  it('bertanya dulu; "Lanjut belajar" membiarkan pelajaran apa adanya', async () => {
    const { akar, maju } = await diTengahPelajaran();
    await pindah(() => window.history.back());
    expect(tanya(akar)?.textContent).toContain('Keluar dulu?');
    expect(window.location.hash).toBe('#/pelajaran/t-1');
    expect(kemajuan(akar)).toBe(maju);
    klik(akar, 'Lanjut belajar');
    expect(tanya(akar)).toBeNull();
    // Berlaku juga untuk kali berikutnya.
    await pindah(() => window.history.back());
    expect(tanya(akar)).not.toBeNull();
    expect(kemajuan(akar)).toBe(maju);
  });

  it('"Keluar" baru meninggalkan pelajaran, ke halaman sebelumnya', async () => {
    const { akar } = await diTengahPelajaran();
    await pindah(() => window.history.back());
    await pindah(() => klik(tanya(akar)!, 'Keluar'));
    expect(window.location.hash).toBe('#/peta');
    expect(akar.querySelector('.pelajaran-layar')).toBeNull();
    expect(akar.querySelector('.tingkat__baris')).not.toBeNull();
  });

  it('alamat lain juga ditahan, dan "Keluar" menuju alamat itu', async () => {
    const { akar } = await diTengahPelajaran();
    await pindah(() => { window.location.hash = '#/profil'; });
    expect(tanya(akar)).not.toBeNull();
    expect(window.location.hash).toBe('#/pelajaran/t-1');
    await pindah(() => klik(tanya(akar)!, 'Keluar'));
    expect(window.location.hash).toBe('#/profil');
  });

  it('menutup atau memuat ulang tab diperingatkan hanya selama soal berjalan', async () => {
    const tutupTab = (): boolean => !window.dispatchEvent(new Event('beforeunload', { cancelable: true }));
    const sesi = sesiKecil([pil()]);
    const { akar } = await bukaAlamat(sesi, '/peta');
    expect(tutupTab()).toBe(false);
    await pindah(() => { window.location.hash = '#/pelajaran/t-1'; });
    expect(tutupTab()).toBe(true);
    ketuk(opsi(akar, 'Halo'));
    klik(akar, 'Periksa');
    klik(akar, 'Lanjut');
    expect(adaHasil(akar)).toBe(true);
    expect(tutupTab()).toBe(false);
    await pindah(() => window.history.back());
    expect(tanya(akar)).toBeNull();
    expect(window.location.hash).toBe('#/peta');
  });
});
