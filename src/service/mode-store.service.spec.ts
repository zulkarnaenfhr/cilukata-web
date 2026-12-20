// Tes Mode Anak (T9): mode belum dipilih = Anak, soal bicara selalu mati tanpa PIN, pilihan mode dan bahasa tersimpan.
import { describe, expect, it } from 'vitest';
import { ALL_MODES, isAppMode, isRestricted } from '@base/entity/app-mode.model';
import { allLessons } from '@base/entity/course.model';
import { clearCourseCache, loadCourse, type DataFetcher } from '@resolver/course.resolver';
import { MemoryStorage } from '@base/security/storage.service';
import { LessonRun } from './lesson-run.service';
import { filterForMode, ModeStore } from './mode-store.service';
import { ProgressStore } from './progress-store.service';
import { speakingOff } from './speech-policy.service';
import { storageKey } from '@base/security/versioned-store.service';
import { materiNyata } from '@base/helper/testing/materi.testing';

/** Pengambil palsu yang memberi materi nyata tanpa jaringan. */
const pengambil: DataFetcher = async (url) => materiNyata(url.endsWith('course_en.json') ? 'english' : 'mandarin');

describe('mode dan pembatasan', () => {
  it('hanya Dewasa yang tidak dibatasi; belum dipilih dibatasi seperti Anak', () => {
    expect(ALL_MODES.map(isRestricted)).toEqual([true, true, false]);
    for (const x of ['belumDipilih', 'anak', 'dewasa']) expect(isAppMode(x)).toBe(true);
    for (const x of ['Anak', '', null, 1, undefined]) expect(isAppMode(x)).toBe(false);
  });

  it('pelajar baru: belum dipilih, dibatasi, dan tidak ada yang ditulis', () => {
    const s = new MemoryStorage();
    const m = new ModeStore(s);
    expect([m.mode, m.restricted, m.hasChosen, m.loadStatus]).toEqual(['belumDipilih', true, false, 'kosong']);
    expect(s.getItem(storageKey('mode'))).toBeNull();
  });
});

describe('soal bicara mati di Mode Anak', () => {
  it('Anak dan belum dipilih: bicara mati walau browser punya pengenalan ucapan; Dewasa: ikut browser', () => {
    for (const ada of [true, false]) {
      expect(speakingOff('anak', ada)).toBe(true);
      expect(speakingOff('belumDipilih', ada)).toBe(true);
    }
    expect(speakingOff('dewasa', true)).toBe(false);
    expect(speakingOff('dewasa', false)).toBe(true);
  });

  it('tidak ada soal bicara di sesi Mode Anak, untuk setiap pelajaran kedua bahasa', async () => {
    clearCourseCache();
    for (const b of ['mandarin', 'english'] as const) {
      for (const mode of ['anak', 'belumDipilih'] as const) {
        const c = await loadCourse(b, { filter: filterForMode(mode) }, pengambil);
        for (const l of allLessons(c)) {
          // Pengenalan ucapan "ada" tetap tidak menyalakan soal bicara di Mode Anak.
          const sesi = new LessonRun(l.exercises, false, false, speakingOff(mode, true));
          expect(sesi.queue.some((e) => e.type === 'speak'), `${b} ${mode} ${l.id}`).toBe(false);
          expect(sesi.queue.some((e) => e.type !== 'info' && e.type !== 'dialog'), l.id).toBe(true);
        }
      }
    }
  });

  it('Mode Dewasa menyalakan soal bicara bila browser mendukung', async () => {
    clearCourseCache();
    const c = await loadCourse('mandarin', { filter: filterForMode('dewasa') }, pengambil);
    const ada = allLessons(c).filter((l) => l.exercises.some((e) => e.type === 'speak'));
    expect(ada.length).toBeGreaterThan(50);
    const sesi = new LessonRun(ada[0]!.exercises, false, false, speakingOff('dewasa', true));
    expect(sesi.queue.some((e) => e.type === 'speak')).toBe(true);
    const tanpa = new LessonRun(ada[0]!.exercises, false, false, speakingOff('dewasa', false));
    expect(tanpa.queue.some((e) => e.type === 'speak')).toBe(false);
  });

  it('tidak ada jalur PIN: mode bisa diganti langsung dan tersimpan', () => {
    const m = new ModeStore(new MemoryStorage());
    m.chooseKids();
    m.chooseAdult();
    expect(m.mode).toBe('dewasa');
    expect(m.restricted).toBe(false);
  });
});

describe('saringan sesuai mode', () => {
  it('Anak dan belum dipilih memberi 580 pelajaran Mandarin, Dewasa 634', async () => {
    clearCourseCache();
    expect(filterForMode('dewasa')).toBeUndefined();
    for (const [mode, jumlah] of [['anak', 580], ['belumDipilih', 580], ['dewasa', 634]] as const) {
      const c = await loadCourse('mandarin', { filter: filterForMode(mode) }, pengambil);
      expect(allLessons(c), mode).toHaveLength(jumlah);
    }
    const en = await loadCourse('english', { filter: filterForMode('belumDipilih') }, pengambil);
    expect(allLessons(en)).toHaveLength(364);
  });
});

describe('pilihan tersimpan', () => {
  it('mode tersimpan dan terbaca lagi setelah dibuka ulang', () => {
    const s = new MemoryStorage();
    const a = new ModeStore(s);
    a.chooseKids();
    expect(JSON.parse(s.getItem(storageKey('mode'))!)).toEqual({ v: 1, data: { mode: 'anak' } });
    const b = new ModeStore(s);
    expect([b.mode, b.hasChosen, b.restricted, b.loadStatus]).toEqual(['anak', true, true, 'ok']);
    b.chooseAdult();
    expect(new ModeStore(s).mode).toBe('dewasa');
  });

  it('bahasa tersimpan di kemajuan dan terbaca lagi', () => {
    const s = new MemoryStorage();
    new ProgressStore({ storage: s }).setLanguage('english');
    expect(new ProgressStore({ storage: s }).language).toBe('english');
    expect(new ProgressStore({ storage: new MemoryStorage() }).language).toBe('mandarin'); // bawaan
  });

  it('data mode rusak disalin lalu diperlakukan sebagai belum dipilih (Anak)', () => {
    for (const rusak of ['{bukan json', JSON.stringify({ v: 1, data: { mode: 'admin' } }), JSON.stringify({ v: 1, data: null }), JSON.stringify({ v: 9, data: { mode: 'dewasa' } })]) {
      const s = new MemoryStorage();
      s.setItem(storageKey('mode'), rusak);
      const m = new ModeStore(s);
      expect(m.mode, rusak).toBe('belumDipilih');
      expect(m.restricted, rusak).toBe(true);
      expect(s.getItem(storageKey('mode') + '.rusak'), rusak).toBe(rusak);
    }
  });

  it('penyimpanan penuh tidak melempar galat dan mode tetap berlaku sampai ditutup', () => {
    const penuh = { getItem: () => null, setItem: () => { throw new Error('penuh'); }, removeItem: () => undefined };
    const m = new ModeStore(penuh);
    m.chooseAdult();
    expect(m.mode).toBe('dewasa');
    expect(m.saveOk).toBe(false);
  });

  it('pendengar diberi tahu saat mode berganti', () => {
    const m = new ModeStore(new MemoryStorage());
    let n = 0;
    const stop = m.subscribe(() => n++);
    m.chooseKids();
    m.chooseAdult();
    stop();
    m.chooseKids();
    expect(n).toBe(2);
  });
});
