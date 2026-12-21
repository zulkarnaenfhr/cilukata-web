// Tes kemajuan Video Call di ProgressStore (T29). Skenario diambil dari CallStoryProgressTests dan OfflineCallTests di iOS.
import { describe, expect, it } from 'vitest';
import type { Course } from '@base/entity/course.model';
import type { Topik } from '@base/entity/panggilan.model';
import { MemoryStorage } from '@base/security/storage.service';
import { storageKey } from '@base/security/versioned-store.service';
import { ProgressStore, validateProgress } from './progress-store.service';

const buka = (storage = new MemoryStorage()) => new ProgressStore({ storage, clock: () => new Date(Date.UTC(2026, 11, 15, 2)), timeZone: () => 'UTC' });

const KURSUS: Course = {
  title: 'x',
  sections: [{ id: 's', title: 's', subtitle: 's', units: ['u1', 'u2', 'u3'].map((id) => (
    { id, title: id, subtitle: id, color: '#000000', lessons: [{ id: `${id}-1`, title: 't', subtitle: 's', icon: 'i', exercises: [] }] })) }],
};
const TOPIK: Topik[] = ['u1', 'u2', 'u3'].map((id) => ({ id, judul: id, keterangan: id, unitId: id, percakapan: [] }));

describe('cerita panjang', () => {
  it('babak tersimpan bertahan saat dibuka lagi; babak 5 menandai tamat dan mengosongkan babak', () => {
    const simpanan = new MemoryStorage();
    const p = buka(simpanan);
    expect([p.storyChapter('b2'), p.storyFinished('b2')]).toEqual([null, false]);
    p.finishStoryChapter('b2', 1);
    expect(buka(simpanan).storyChapter('b2')).toBe(2);
    p.finishStoryChapter('b2', 5);
    expect([p.storyChapter('b2'), p.storyFinished('b2')]).toEqual([null, true]);
    p.finishStoryChapter('b2', 1);
    expect([p.storyChapter('b2'), p.storyFinished('b2')]).toEqual([2, true]);
  });

  it('nomor babak di luar 1-5 diabaikan', () => {
    const p = buka();
    for (const n of [0, 6, -1, 1.5]) p.finishStoryChapter('b2', n);
    expect(p.storyChapter('b2')).toBeNull();
  });

  it('atur ulang menghapus babak, tanda tamat, dan telepon selesai', () => {
    const p = buka();
    p.finishStoryChapter('b2', 2);
    p.finishCall('b2');
    p.resetAll();
    expect([p.storyChapter('b2'), p.callDone('b2')]).toEqual([null, false]);
  });

  it('data rusak di kolom cerita tidak merusak kemajuan lain; data lama tanpa kolom tetap terbaca', () => {
    const rusak = validateProgress({ xp: 40, stories: { b2: { next: 9 }, b4: 'x', b8: { next: 3, done: 'ya' } }, callsDone: [1, 'b1'] })!;
    expect(rusak.xp).toBe(40);
    expect(rusak.stories).toEqual({ b8: { next: 3, done: false } });
    expect(rusak.callsDone).toEqual(['b1']);
    const lama = validateProgress({ xp: 7 })!;
    expect([lama.stories, lama.callsDone]).toEqual([{}, []]);
    expect(validateProgress({ xp: 7, stories: 'x', callsDone: 'y' })!.stories).toEqual({});
  });

  it('kemajuan tersimpan di kunci yang sama dengan kemajuan lain', () => {
    const simpanan = new MemoryStorage();
    const p = buka(simpanan);
    p.finishStoryChapter('b4', 3);
    expect(simpanan.getItem(storageKey('progress'))).toContain('"b4"');
  });
});

describe('topik terbuka', () => {
  it('pertama selalu terbuka; berikutnya setelah topik sebelumnya selesai atau pelajaran unitnya lulus', () => {
    const p = buka();
    p.configure(KURSUS);
    const terbuka = () => TOPIK.map((_, i) => p.isCallUnlocked(TOPIK, i, KURSUS));
    expect(terbuka()).toEqual([true, false, false]);
    p.finishCall('u1');
    expect(terbuka()).toEqual([true, true, false]);
    p.finish({ id: 'u3-1' }, 10);
    expect(terbuka()).toEqual([true, true, true]);
  });

  it('latihan bercerita terbuka berurutan; mode bebas membuka semua', () => {
    const p = buka();
    const ids = ['en-story-1', 'en-story-2', 'en-story-3'];
    expect(ids.map((_, i) => p.isStoryUnlocked(ids, i))).toEqual([true, false, false]);
    p.finishCall(ids[0]!);
    expect(ids.map((_, i) => p.isStoryUnlocked(ids, i))).toEqual([true, true, false]);
    p.setFreeMode(true);
    expect(p.isStoryUnlocked(ids, 2)).toBe(true);
  });
});
