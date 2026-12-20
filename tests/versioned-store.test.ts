// Tes penyimpanan berversi: tulis-baca, migrasi, data rusak, dan data dari versi lebih baru.
import { describe, expect, it } from 'vitest';
import { MemoryStorage } from '../src/services/key-value-store';
import { storageKey, VersionedStore } from '../src/services/versioned-store';

const KUNCI = storageKey('progress');

interface V3 {
  xp: number;
  nama: string;
  bahasa: string;
}

/** Penyimpanan contoh dengan 3 versi: v1 {xp}, v2 menambah nama, v3 menambah bahasa. */
function buat(storage = new MemoryStorage()) {
  const store = new VersionedStore<V3>({
    key: KUNCI,
    version: 3,
    storage,
    migrations: {
      1: (d) => ({ ...(d as object), nama: 'Pelajar' }),
      2: (d) => ({ ...(d as object), bahasa: 'mandarin' }),
    },
    // Memeriksa bentuk akhir dan menolak isi yang tidak masuk akal.
    validate: (d) => {
      const o = d as Partial<V3> | null;
      return o && typeof o.xp === 'number' && typeof o.nama === 'string' && typeof o.bahasa === 'string' ? (o as V3) : null;
    },
  });
  return { storage, store };
}

describe('storageKey', () => {
  it('memakai pola cilukata.<nama>.v<generasi>', () => {
    expect(storageKey('progress')).toBe('cilukata.progress.v1');
    expect(storageKey('library', 2)).toBe('cilukata.library.v2');
  });
});

describe('tulis dan baca', () => {
  it('belum ada data: status kosong dan tidak ada salinan', () => {
    const { store, storage } = buat();
    expect(store.load()).toEqual({ status: 'kosong', data: null });
    expect(storage.getItem(KUNCI + '.rusak')).toBeNull();
  });

  it('save menulis amplop {v, data} dan load membacanya kembali', () => {
    const { store, storage } = buat();
    expect(store.save({ xp: 10, nama: 'Budi', bahasa: 'english' })).toBe(true);
    expect(JSON.parse(storage.getItem(KUNCI)!)).toEqual({ v: 3, data: { xp: 10, nama: 'Budi', bahasa: 'english' } });
    expect(store.load()).toEqual({ status: 'ok', data: { xp: 10, nama: 'Budi', bahasa: 'english' }, fromVersion: 3 });
  });

  it('clear menghapus data', () => {
    const { store } = buat();
    store.save({ xp: 1, nama: 'a', bahasa: 'b' });
    store.clear();
    expect(store.load().status).toBe('kosong');
  });

  it('save yang gagal (ruang penuh) mengembalikan false tanpa melempar galat', () => {
    const { store, storage } = buat();
    storage.setItem = () => {
      throw new DOMException('penuh', 'QuotaExceededError');
    };
    expect(store.save({ xp: 1, nama: 'a', bahasa: 'b' })).toBe(false);
  });

  it('getItem yang melempar galat dianggap belum ada data', () => {
    const { store, storage } = buat();
    storage.getItem = () => {
      throw new Error('dilarang');
    };
    expect(store.load().status).toBe('kosong');
  });
});

describe('migrasi', () => {
  it('data v1 dimigrasi lewat dua langkah ke v3', () => {
    const { store, storage } = buat();
    storage.setItem(KUNCI, JSON.stringify({ v: 1, data: { xp: 250 } }));
    expect(store.load()).toEqual({ status: 'dimigrasi', data: { xp: 250, nama: 'Pelajar', bahasa: 'mandarin' }, fromVersion: 1 });
    expect(storage.getItem(KUNCI + '.rusak')).toBeNull(); // data lama yang terbaca tidak perlu salinan
  });

  it('data v2 hanya menjalani migrasi terakhir', () => {
    const { store, storage } = buat();
    storage.setItem(KUNCI, JSON.stringify({ v: 2, data: { xp: 5, nama: 'Sari' } }));
    expect(store.load().data).toEqual({ xp: 5, nama: 'Sari', bahasa: 'mandarin' });
  });

  it('migrasi tidak menulis ulang sampai save dipanggil, lalu save memakai versi terbaru', () => {
    const { store, storage } = buat();
    const lama = JSON.stringify({ v: 1, data: { xp: 250 } });
    storage.setItem(KUNCI, lama);
    const { data } = store.load();
    expect(storage.getItem(KUNCI)).toBe(lama);
    store.save(data!);
    expect(JSON.parse(storage.getItem(KUNCI)!).v).toBe(3);
  });

  it('migrasi yang melempar galat memperlakukan data sebagai rusak dan menyalinnya', () => {
    const storage = new MemoryStorage();
    const store = new VersionedStore<object>({ key: KUNCI, version: 2, storage, migrations: { 1: () => { throw new Error('salah'); } } });
    const mentah = JSON.stringify({ v: 1, data: { xp: 1 } });
    storage.setItem(KUNCI, mentah);
    expect(store.load()).toMatchObject({ status: 'rusak', data: null, fromVersion: 1 });
    expect(storage.getItem(KUNCI + '.rusak')).toBe(mentah);
  });

  it('versi 1 saja tidak butuh migrasi, dan migrasi yang kurang ditolak saat dibuat', () => {
    expect(() => new VersionedStore({ key: KUNCI, version: 1, storage: new MemoryStorage() })).not.toThrow();
    expect(() => new VersionedStore({ key: KUNCI, version: 2, storage: new MemoryStorage() })).toThrow('migrasi dari versi 1');
    expect(() => new VersionedStore({ key: KUNCI, version: 0, storage: new MemoryStorage() })).toThrow('version');
  });
});

describe('data rusak', () => {
  /** Nilai yang bukan amplop sah: bukan JSON, bukan objek, tanpa v, v salah, tanpa data, isi tak masuk akal. */
  const rusak = ['teks biasa', '{"xp":250}', 'null', '[1,2]', '42', '{"v":"1","data":{}}', '{"v":0,"data":{}}', '{"v":1.5,"data":{}}', '{"v":3}', '{"v":3,"data":{"xp":"banyak"}}', '{"v":3,"data":null}', '{"v":', ''];

  it('tiap nilai rusak disalin sebelum dipakai, lalu aplikasi tetap bisa menyimpan', () => {
    for (const mentah of rusak) {
      const { store, storage } = buat();
      storage.setItem(KUNCI, mentah);
      expect(store.load().status, mentah).toBe('rusak');
      expect(store.load().data).toBeNull();
      expect(storage.getItem(KUNCI + '.rusak'), mentah).toBe(mentah);
      store.save({ xp: 10, nama: 'a', bahasa: 'b' });
      expect(storage.getItem(KUNCI + '.rusak'), 'salinan tetap ada setelah menyimpan').toBe(mentah);
      expect(storage.getItem(KUNCI + '.rusak.terbaru')).toBeNull();
      expect(store.load().data!.xp).toBe(10);
    }
  });

  it('data rusak berikutnya tidak pernah menimpa salinan pertama', () => {
    const { store, storage } = buat();
    for (const mentah of ['pertama', 'kedua', 'ketiga']) {
      storage.setItem(KUNCI, mentah);
      store.load();
      store.load();
      expect(storage.getItem(KUNCI + '.rusak')).toBe('pertama');
    }
    expect(storage.getItem(KUNCI + '.rusak.terbaru')).toBe('ketiga');
  });
});

describe('data dari versi aplikasi yang lebih baru', () => {
  it('tidak dibaca, disalin, dan tidak merusak data asli sampai pemanggil menyimpan', () => {
    const { store, storage } = buat();
    const mentah = JSON.stringify({ v: 4, data: { xp: 1, hal_baru: true } });
    storage.setItem(KUNCI, mentah);
    expect(store.load()).toEqual({ status: 'lebih-baru', data: null, fromVersion: 4 });
    expect(storage.getItem(KUNCI + '.rusak')).toBe(mentah);
    expect(storage.getItem(KUNCI)).toBe(mentah);
  });
});

describe('tanpa validate', () => {
  it('isi diterima apa adanya', () => {
    const storage = new MemoryStorage();
    const store = new VersionedStore<{ a: number }>({ key: KUNCI, version: 1, storage });
    store.save({ a: 1 });
    expect(store.load().data).toEqual({ a: 1 });
  });

  it('data bernilai null tanpa validate tetap dianggap rusak', () => {
    const storage = new MemoryStorage();
    storage.setItem(KUNCI, '{"v":1,"data":null}');
    const store = new VersionedStore<{ a: number }>({ key: KUNCI, version: 1, storage });
    expect(store.load().status).toBe('rusak');
  });
});

describe('dengan localStorage sungguhan (jsdom)', () => {
  it('data rusak di localStorage disalin ke kunci .rusak, data baik bertahan antar-instansi', () => {
    localStorage.clear();
    localStorage.setItem(KUNCI, 'bukan json');
    const a = new VersionedStore<{ xp: number }>({ key: KUNCI, version: 1, storage: localStorage });
    expect(a.load().status).toBe('rusak');
    expect(localStorage.getItem(KUNCI + '.rusak')).toBe('bukan json');
    a.save({ xp: 7 });
    // Instansi baru (seperti membuka ulang aplikasi) membaca nilai yang sama.
    const b = new VersionedStore<{ xp: number }>({ key: KUNCI, version: 1, storage: localStorage });
    expect(b.load().data).toEqual({ xp: 7 });
    localStorage.clear();
  });
});
