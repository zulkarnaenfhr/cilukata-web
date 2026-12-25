// Tes ProgressStore (T6). Skenario diambil dari tes iOS (StreakTests, CourseTests, HomeTests, MistakeBookTests, ContentFilterTests)
// dan memakai materi nyata (634 pelajaran Mandarin, 423 Inggris).
import { describe, expect, it } from 'vitest';
import type { Course } from '@base/entity/course.model';
import { allLessons } from '@base/entity/course.model';
import { MemoryStorage } from '@base/security/storage.service';
import { dayKey, dayNumber, ProgressStore } from './progress-store.service';
import { storageKey } from '@base/security/versioned-store.service';
import acuan from '@tests/data/acuan-swift.json';
import { materiNyata } from '@base/helper/testing/materi.testing';

/** Saat (instan) untuk tanggal dan jam lokal tertentu di sebuah zona waktu (zona tes tanpa DST). */
function saat(zone: string, day: number, hour: number): Date {
  const utc = Date.UTC(2026, 11, day, hour);
  const local = new Date(utc).toLocaleString('sv-SE', { timeZone: zone }).replace(' ', 'T') + 'Z';
  return new Date(utc - (Date.parse(local) - utc));
}

/** Membuka penyimpanan pada tanggal dan jam tertentu (seperti `store(zone, day, hour)` di StreakTests). */
function buka(storage: MemoryStorage, zone: string, day: number, hour: number): ProgressStore {
  return new ProgressStore({ storage, clock: () => saat(zone, day, hour), timeZone: () => zone });
}

/** Penyimpanan baru yang kosong dengan jam tetap. */
function baru(course?: Course, storage = new MemoryStorage()): ProgressStore {
  const p = new ProgressStore({ storage, clock: () => saat('Asia/Jakarta', 15, 9), timeZone: () => 'Asia/Jakarta' });
  if (course) p.configure(course);
  return p;
}

describe('tanggal', () => {
  it('dayKey memakai zona waktu yang diminta', () => {
    const t = new Date(Date.UTC(2026, 11, 14, 20)); // 14 Des 20:00 UTC
    expect(dayKey(t, 'UTC')).toBe('2026-12-14');
    expect(dayKey(t, 'Asia/Jakarta')).toBe('2026-12-15'); // UTC+7
    expect(dayKey(t, 'Asia/Jayapura')).toBe('2026-12-15'); // UTC+9
  });

  it('dayNumber selisih satu hari tepat dan menolak tanggal mustahil', () => {
    expect(dayNumber('2026-12-15')! - dayNumber('2026-12-14')!).toBe(1);
    expect(dayNumber('2027-01-01')! - dayNumber('2026-12-31')!).toBe(1);
    for (const x of ['2026-02-31', '2026-13-01', 'kemarin', '', '2026-1-1']) expect(dayNumber(x)).toBeNull();
  });
});

describe('hari beruntun (perbaikan iOS)', () => {
  it('belajar tanpa poin dihitung sekali sehari, tersimpan, dan putus setelah dua hari', () => {
    const s = new MemoryStorage();
    buka(s, 'Asia/Jakarta', 14, 9).recordStudy();
    const p = buka(s, 'Asia/Jakarta', 15, 9);
    expect(p.displayStreak).toBe(1);
    p.recordStudy();
    p.recordStudy();
    expect(p.displayStreak).toBe(2);
    expect(p.xp).toBe(0);
    expect(buka(s, 'Asia/Jakarta', 15, 20).displayStreak).toBe(2); // tersimpan
    expect(buka(s, 'Asia/Jakarta', 17, 9).displayStreak).toBe(0);
  });

  it('pindah zona waktu tetap beruntun, ke barat maupun ke timur', () => {
    for (const [dari, ke] of [['Asia/Makassar', 'Asia/Jakarta'], ['Asia/Jayapura', 'Asia/Jakarta'], ['Asia/Jakarta', 'Asia/Jayapura']] as const) {
      const s = new MemoryStorage();
      buka(s, dari, 14, 10).recordStudy();
      const p = buka(s, ke, 15, 10);
      expect(p.displayStreak, `${dari} ke ${ke}`).toBe(1);
      p.recordStudy();
      expect(p.displayStreak, `${dari} ke ${ke}`).toBe(2);
    }
  });

  it('terbang ke zona yang masih kemarin tidak menambah hari dua kali', () => {
    const s = new MemoryStorage();
    buka(s, 'Asia/Jayapura', 14, 10).recordStudy();
    buka(s, 'Asia/Jayapura', 15, 0).recordStudy();
    buka(s, 'Asia/Jakarta', 14, 23).recordStudy();
    const p = buka(s, 'Asia/Jakarta', 15, 9);
    p.recordStudy();
    expect(p.displayStreak).toBe(2);
  });

  it('layar yang dibiarkan terbuka ikut berubah saat hari berganti', () => {
    const s = new MemoryStorage();
    const p = buka(s, 'Asia/Jakarta', 14, 10);
    p.finish({ id: 'a' }, 10);
    expect(p.displayStreak).toBe(1);
    expect(p.todayXP).toBe(10);
    p.clock = () => saat('Asia/Jakarta', 16, 10);
    expect(p.displayStreak).toBe(0);
    expect(p.todayXP).toBe(0);
  });

  it('belajar pertama kali menjadi 1, hari berikutnya 2, terputus kembali ke 1', () => {
    const s = new MemoryStorage();
    expect(baru(undefined, s).displayStreak).toBe(0);
    const a = buka(s, 'Asia/Jakarta', 10, 8);
    a.finish({ id: 'x' }, 5);
    expect(a.streak).toBe(1);
    const b = buka(s, 'Asia/Jakarta', 11, 8);
    b.finish({ id: 'y' }, 5);
    expect(b.streak).toBe(2);
    const c = buka(s, 'Asia/Jakarta', 14, 8);
    expect(c.displayStreak).toBe(0);
    c.finish({ id: 'z' }, 5);
    expect(c.streak).toBe(1);
  });

  it('addXP dan finish mengisi XP harian per tanggal', () => {
    const s = new MemoryStorage();
    const p = buka(s, 'Asia/Jakarta', 14, 8);
    p.finish({ id: 'a' }, 15);
    p.addXP(5);
    expect(p.xp).toBe(20);
    expect(p.todayXP).toBe(20);
    const besok = buka(s, 'Asia/Jakarta', 15, 8);
    expect(besok.todayXP).toBe(0);
    expect(besok.xp).toBe(20);
  });
});

describe('hari beruntun dibandingkan dengan Swift', () => {
  it('300 kejadian acak di 6 zona waktu memberi angka yang sama dengan logika Swift', () => {
    const s = new MemoryStorage();
    const hasil: number[][] = [];
    const p = new ProgressStore({ storage: s });
    for (const e of acuan.hariBeruntun.kejadian) {
      p.clock = () => saat(e.zone, e.day, e.hour);
      p.timeZone = () => e.zone;
      const sebelum = p.displayStreak;
      p.recordStudy();
      hasil.push([sebelum, p.streak, p.displayStreak]);
    }
    expect(hasil).toEqual(acuan.hariBeruntun.hasil);
    // Dan sama setelah dibuka ulang dari penyimpanan di tengah jalan.
    const lagi = new ProgressStore({ storage: s, clock: p.clock, timeZone: p.timeZone });
    expect([lagi.streak, lagi.displayStreak]).toEqual([p.streak, p.displayStreak]);
  });
});

describe('penguncian, lompat, dan status (materi nyata)', () => {
  const zh = materiNyata('mandarin');
  const semua = allLessons(zh);

  it('pelajaran terbuka berurutan sepanjang seluruh kursus', () => {
    const p = baru(zh);
    expect(p.isUnlocked(semua[0]!)).toBe(true);
    expect(p.isUnlocked(semua[1]!)).toBe(false);
    semua.forEach((l, i) => {
      expect(p.currentLesson()?.id, `saat ini ${l.id}`).toBe(l.id);
      expect(p.isUnlocked(l)).toBe(true);
      if (i + 1 < semua.length) expect(p.isUnlocked(semua[i + 1]!), `${semua[i + 1]!.id} terbuka terlalu cepat`).toBe(false);
      p.finish(l, 10);
    });
    expect(p.currentLesson()).toBeUndefined();
    expect(p.xp).toBe(semua.length * 10);
    expect(p.completedInLanguage).toBe(634);
  });

  it('mode bebas membuka semua pelajaran', () => {
    const p = baru(zh);
    p.setFreeMode(true);
    expect(semua.every((l) => p.isUnlocked(l))).toBe(true);
  });

  it('lompat menandai yang sebelumnya dilewati tanpa poin, tujuan terbuka, setelahnya tetap terkunci', () => {
    const p = baru(zh);
    const target = semua[20]!;
    expect(p.isUnlocked(target)).toBe(false);
    expect(p.lessonsToSkip(target)).toHaveLength(20);
    p.jump(target);
    expect(p.isUnlocked(target)).toBe(true);
    expect(p.currentLesson()?.id).toBe(target.id);
    expect(p.isUnlocked(semua[21]!)).toBe(false);
    expect(semua.slice(0, 20).every((l) => p.isSkipped(l) && p.isUnlocked(l))).toBe(true);
    expect(p.xp).toBe(0);
    p.finish(semua[5]!, 10);
    expect(p.isSkipped(semua[5]!)).toBe(false); // dikerjakan: bukan "dilewati" lagi
    p.finish(target, 10);
    expect(p.isUnlocked(semua[21]!)).toBe(true);
    expect(p.lessonsToSkip(semua[21]!)).toHaveLength(0);
    p.resetAll();
    expect(p.isSkipped(semua[0]!)).toBe(false);
  });

  it('lompat berulang tidak menggandakan penanda dan tersimpan', () => {
    const s = new MemoryStorage();
    const p = baru(zh, s);
    p.jump(semua[3]!);
    p.jump(semua[3]!);
    const lagi = baru(zh, s);
    expect(lagi.lessonsToSkip(semua[3]!)).toHaveLength(0);
    expect(lagi.isSkipped(semua[0]!)).toBe(true);
    expect(JSON.parse(s.getItem(storageKey('progress'))!).data.skipped).toEqual([semua[0]!.id, semua[1]!.id, semua[2]!.id]);
  });

  it('status tiap kartu', () => {
    const l = semua;
    const p = baru(zh);
    expect(p.status(l[0]!)).toBe('sekarang');
    expect(p.status(l[1]!)).toBe('terkunci');
    p.finish(l[0]!, 10);
    p.jump(l[3]!);
    expect(l.slice(0, 5).map((x) => p.status(x))).toEqual(['selesai', 'dilewati', 'dilewati', 'sekarang', 'terkunci']);
    p.setFreeMode(true);
    expect(p.status(l[3]!)).toBe('sekarang');
    expect(p.status(l[4]!)).toBe('terbuka');
    p.finish(l[1]!, 5);
    expect(p.status(l[1]!)).toBe('selesai'); // dilewati lalu dikerjakan menjadi selesai
  });

  it('lompat hanya menandai pelajaran yang tampil (materi tersaring)', () => {
    // Materi disaring: buang satu unit di tengah; pelajarannya tidak boleh ikut ditandai.
    const unitTutup = zh.sections[0]!.units[1]!;
    const tersaring: Course = {
      ...zh,
      sections: zh.sections.map((s, i) => (i === 0 ? { ...s, units: s.units.filter((u) => u.id !== unitTutup.id) } : s)),
    };
    const p = baru(tersaring);
    const target = allLessons(tersaring)[allLessons(tersaring).length - 1]!;
    p.jump(target);
    for (const l of unitTutup.lessons) expect(p.isSkipped(l)).toBe(false);
    expect(p.lessonsToSkip(target)).toHaveLength(0);
  });

  it('pelajaran yang sudah selesai tetap terbuka walau materi disaring ulang, dan hitungan bahasa tidak turun', () => {
    const p = baru(zh);
    for (const l of semua) p.finish(l, 1);
    const sedikit: Course = { ...zh, sections: zh.sections.slice(0, 1) };
    p.configure(sedikit);
    expect(allLessons(sedikit).every((l) => p.isCompleted(l))).toBe(true);
    expect(p.completedInLanguage).toBe(634);
    p.setLanguage('english');
    expect(p.completedInLanguage).toBe(0); // bahasa lain dihitung sendiri
  });

  it('pelajaran Inggris memakai awalan en- untuk hitungan bahasa', () => {
    const en = materiNyata('english');
    const p = baru(en);
    p.setLanguage('english');
    for (const l of allLessons(en).slice(0, 7)) p.finish(l, 1);
    expect(p.completedInLanguage).toBe(7);
    expect(p.isUnlocked(allLessons(en)[0]!)).toBe(true);
    expect(p.isUnlocked(allLessons(en)[8]!)).toBe(false);
  });

  it('completedCount per unit dan isNewLearner', () => {
    const p = baru(zh);
    const unit = zh.sections[0]!.units[0]!;
    expect(p.isNewLearner).toBe(true);
    for (const l of unit.lessons.slice(0, 2)) p.finish(l, 1);
    expect(p.completedCount(unit)).toBe(2);
    expect(p.isNewLearner).toBe(false);
  });
});

describe('hati tak terbatas', () => {
  it('hati selalu penuh dan tidak ada yang mengurangi', () => {
    const p = baru();
    expect(ProgressStore.unlimitedHearts).toBe(true);
    for (let i = 0; i < 25; i++) p.noteAnswer(`k${i}`, false);
    expect(p.hearts).toBe(ProgressStore.maxHearts);
  });
});

describe('buku kesalahan', () => {
  /** Salah pada jam tertentu (detik Unix). */
  function salah(p: ProgressStore, key: string, detik = 100): void {
    p.clock = () => new Date(detik * 1000);
    p.noteAnswer(key, false);
  }

  it('salah dicatat, bertambah, dan tersimpan', () => {
    const s = new MemoryStorage();
    const p = baru(undefined, s);
    salah(p, 'a', 100);
    expect(p.mistakes).toEqual({ a: { wrong: 1, right: 0, lastWrong: 100 } });
    salah(p, 'a', 200);
    expect(p.mistakes).toEqual({ a: { wrong: 2, right: 0, lastWrong: 200 } });
    expect(baru(undefined, s).mistakes).toEqual(p.mistakes);
  });

  it('dua kali benar beruntun mengeluarkan soal; benar tanpa catatan tidak menambah apa pun', () => {
    const p = baru();
    p.noteAnswer('a', true);
    expect(p.mistakes).toEqual({});
    salah(p, 'a');
    p.noteAnswer('a', true);
    salah(p, 'a');
    p.noteAnswer('a', true);
    expect(p.mistakes.a?.right).toBe(1); // benar, salah, benar: masih ada
    p.noteAnswer('a', true);
    expect(p.mistakes.a).toBeUndefined();
  });

  it('paling banyak 200; yang paling lama dibuang, bukan yang baru masuk', () => {
    const p = baru();
    for (let i = 0; i < 200; i++) salah(p, `k${i}`, 1000 + i);
    salah(p, 'baru', 5); // jam HP mundur: yang baru masuk tetap tidak boleh terbuang
    expect(Object.keys(p.mistakes)).toHaveLength(200);
    expect(p.mistakes.k0).toBeUndefined();
    expect(p.mistakes.baru).toBeDefined();
    expect(p.mistakes.k1).toBeDefined();
  });
});

describe('penyimpanan dan atur ulang', () => {
  it('semua kolom kembali sama setelah dibuka ulang', () => {
    const s = new MemoryStorage();
    const p = baru(undefined, s);
    p.setUserName('Budi');
    p.setChineseName('布迪');
    p.setLanguage('english');
    p.setFreeMode(true);
    p.finish({ id: 'en-b1v1' }, 15);
    p.jump({ id: 'en-b1v1' });
    salah(p, 'k');
    const q = baru(undefined, s);
    expect(q.loadStatus).toBe('ok');
    expect([q.userName, q.chineseName, q.language, q.freeMode, q.xp]).toEqual(['Budi', '布迪', 'english', true, 15]);
    expect(q.timesCompleted({ id: 'en-b1v1' })).toBe(1);
    expect(q.mistakes.k).toBeDefined();
    expect(q.learnerName().id).toBe('Budi');

    function salah(x: ProgressStore, k: string): void { x.noteAnswer(k, false); }
  });

  it('pelajar baru: nilai awal, tidak ada yang ditulis sampai ada perubahan', () => {
    const s = new MemoryStorage();
    const p = baru(undefined, s);
    expect(p.loadStatus).toBe('kosong');
    expect([p.xp, p.streak, p.language, p.userName, p.dailyGoal, p.freeMode]).toEqual([0, 0, 'mandarin', 'Pelajar', 30, false]);
    expect(s.getItem(storageKey('progress'))).toBeNull();
    expect(p.learnerName().id).toBe('Andi');
  });

  it('data rusak disalin lalu dimulai dari kosong; data kolom hilang dilengkapi', () => {
    const s = new MemoryStorage();
    s.setItem(storageKey('progress'), '{bukan json');
    const p = baru(undefined, s);
    expect(p.loadStatus).toBe('rusak');
    expect(p.xp).toBe(0);
    expect(s.getItem(storageKey('progress') + '.rusak')).toBe('{bukan json');
    // Isi tak masuk akal juga dianggap rusak.
    const t = new MemoryStorage();
    t.setItem(storageKey('progress'), JSON.stringify({ v: 1, data: { xp: -5 } }));
    expect(baru(undefined, t).loadStatus).toBe('rusak');
    // Hanya sebagian kolom: sisanya bawaan.
    const u = new MemoryStorage();
    u.setItem(storageKey('progress'), JSON.stringify({ v: 1, data: { xp: 40, language: 'english' } }));
    const q = baru(undefined, u);
    expect([q.loadStatus, q.xp, q.language, q.userName, q.dailyGoal]).toEqual(['ok', 40, 'english', 'Pelajar', 30]);
  });

  it('atur ulang menghapus kemajuan tetapi mempertahankan nama dan bahasa', () => {
    const s = new MemoryStorage();
    const p = baru(undefined, s);
    p.setUserName('Budi');
    p.setLanguage('english');
    p.finish({ id: 'en-b1v1' }, 15);
    p.noteAnswer('k', false);
    p.resetAll();
    expect([p.xp, p.streak, p.todayXP, p.completedInLanguage, p.displayStreak]).toEqual([0, 0, 0, 0, 0]);
    expect(p.mistakes).toEqual({});
    expect([p.userName, p.language]).toEqual(['Budi', 'english']);
    expect(baru(undefined, s).xp).toBe(0);
  });

  it('pendengar diberi tahu tiap perubahan dan bisa berhenti', () => {
    const p = baru();
    let n = 0;
    const stop = p.subscribe(() => n++);
    p.addXP(1);
    p.setUserName('X');
    expect(n).toBe(2);
    stop();
    p.addXP(1);
    expect(n).toBe(2);
  });

  it('penyimpanan penuh tidak melempar galat, hanya menandai saveOk', () => {
    const penuh = { getItem: () => null, setItem: () => { throw new Error('penuh'); }, removeItem: () => undefined };
    const p = new ProgressStore({ storage: penuh });
    p.addXP(5);
    expect(p.xp).toBe(5);
    expect(p.saveOk).toBe(false);
  });
});

describe('pengaturan tampilan dan suara (T16)', () => {
  it('bawaan menyala; data lama tanpa kolom ini dianggap menyala', () => {
    const simpan = new MemoryStorage();
    simpan.setItem(storageKey('progress'), JSON.stringify({ v: 1, data: { xp: 10, completed: { a: 1 } } }));
    const p = baru(undefined, simpan);
    expect(p.xp).toBe(10);
    expect(p.showPinyin).toBe(true);
    expect(p.soundEffects).toBe(true);
  });

  it('tersimpan, terbaca lagi, memberi tahu layar, dan tidak ikut terhapus saat atur ulang', () => {
    const simpan = new MemoryStorage();
    const p = baru(undefined, simpan);
    let n = 0;
    p.subscribe(() => { n++; });
    p.setShowPinyin(false);
    p.setSoundEffects(false);
    expect(n).toBe(2);
    p.addXP(10);
    p.resetAll();
    const lagi = baru(undefined, simpan);
    expect(lagi.xp).toBe(0);
    expect(lagi.showPinyin).toBe(false);
    expect(lagi.soundEffects).toBe(false);
  });
});

describe('ProgressStore: data fase 2', () => {
  it('data lama tanpa kolom ujian dan pemanasan tetap terbaca utuh', () => {
    const storage = new MemoryStorage();
    storage.setItem('cilukata.progress.v1', JSON.stringify({ v: 1, data: { completed: { 'b1-1': 2 }, xp: 30, mistakes: {} } }));
    const p = new ProgressStore({ storage });
    expect(p.loadStatus).toBe('ok');
    expect(p.xp).toBe(30);
    expect(p.examBest).toEqual({});
    expect(p.warmupShownToday).toBe(false);
  });

  it('nilai ujian dan tanda pemanasan tersimpan, lalu terhapus oleh atur ulang', () => {
    const storage = new MemoryStorage();
    const p = new ProgressStore({ storage });
    p.finishExam('u1', 70);
    p.markWarmupShown();
    const lagi = new ProgressStore({ storage });
    expect(lagi.examBest).toEqual({ u1: 70 });
    expect(lagi.warmupShownToday).toBe(true);
    lagi.resetAll();
    expect(new ProgressStore({ storage }).examBest).toEqual({});
    expect(lagi.warmupShownToday).toBe(false);
  });
});

describe('ProgressStore: pengaturan pengingat', () => {
  it('bawaan mati jam 19.00, bertahan setelah atur ulang, dan nilai aneh diabaikan', () => {
    const storage = new MemoryStorage();
    const p = new ProgressStore({ storage });
    expect([p.reminderOn, p.reminderMinutes]).toEqual([false, 1140]);
    p.setReminderOn(true);
    p.setReminderMinutes(450);
    p.setReminderMinutes(-1);
    p.setReminderMinutes(1440);
    p.resetAll();
    const lagi = new ProgressStore({ storage });
    expect([lagi.reminderOn, lagi.reminderMinutes]).toEqual([true, 450]);
  });
});
