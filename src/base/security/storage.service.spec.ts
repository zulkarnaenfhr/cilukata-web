// Tes tempat simpan kunci-nilai dan permintaan penyimpanan tetap.
import { afterEach, describe, expect, it, vi } from 'vitest';
import { defaultStorage, isPersisted, MemoryStorage, requestPersistence } from './storage.service';

afterEach(() => {
  vi.unstubAllGlobals();
  localStorage.clear();
});

describe('MemoryStorage', () => {
  it('menyimpan, membaca, dan menghapus nilai', () => {
    const s = new MemoryStorage();
    expect(s.getItem('a')).toBeNull();
    s.setItem('a', '1');
    expect(s.getItem('a')).toBe('1');
    s.removeItem('a');
    expect(s.getItem('a')).toBeNull();
  });
});

describe('defaultStorage', () => {
  it('memakai localStorage bila bisa ditulis, tanpa meninggalkan kunci uji', () => {
    expect(defaultStorage()).toBe(localStorage);
    expect(localStorage.length).toBe(0);
  });

  it('memakai memori bila localStorage melarang tulis', () => {
    const larang = { getItem: () => null, removeItem: () => {}, setItem: () => { throw new DOMException('dilarang', 'SecurityError'); } };
    vi.stubGlobal('localStorage', larang);
    const s = defaultStorage();
    expect(s).toBeInstanceOf(MemoryStorage);
    s.setItem('a', '1');
    expect(s.getItem('a')).toBe('1');
  });

  it('memakai memori bila mengakses localStorage sendiri melempar galat', () => {
    vi.stubGlobal('localStorage', undefined);
    expect(defaultStorage()).toBeInstanceOf(MemoryStorage);
  });
});

describe('requestPersistence', () => {
  it('true bila browser memberi izin, false bila menolak', async () => {
    expect(await requestPersistence({ persist: async () => true })).toBe(true);
    expect(await requestPersistence({ persist: async () => false })).toBe(false);
  });

  it('false bila tidak didukung atau gagal, tanpa melempar galat', async () => {
    expect(await requestPersistence(undefined)).toBe(false);
    expect(await requestPersistence({})).toBe(false);
    expect(await requestPersistence({ persist: async () => { throw new Error('x'); } })).toBe(false);
  });
});

describe('isPersisted', () => {
  it('membaca jawaban browser, dan tidak pernah melempar galat', async () => {
    expect(await isPersisted({ persisted: async () => true })).toBe(true);
    expect(await isPersisted({ persisted: async () => false })).toBe(false);
    expect(await isPersisted(undefined)).toBe(false);
    expect(await isPersisted({})).toBe(false);
    expect(await isPersisted({ persisted: async () => { throw new Error('x'); } })).toBe(false);
  });
});
