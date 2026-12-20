// Tes salinan data rusak. Mengikuti DataSafetyTests di aplikasi iOS.
import { describe, expect, it } from 'vitest';
import { MemoryStorage } from '../src/services/key-value-store';
import { keepRawBackup } from '../src/services/raw-backup';

const KUNCI = 'cilukata.progress.v1';

describe('keepRawBackup', () => {
  it('tidak ada data: tidak ada salinan', () => {
    const s = new MemoryStorage();
    expect(keepRawBackup(KUNCI, s)).toBe(false);
    expect(s.getItem(KUNCI + '.rusak')).toBeNull();
  });

  it('salinan pertama disimpan di <kunci>.rusak', () => {
    const s = new MemoryStorage();
    s.setItem(KUNCI, 'pertama');
    expect(keepRawBackup(KUNCI, s)).toBe(true);
    expect(s.getItem(KUNCI + '.rusak')).toBe('pertama');
    expect(s.getItem(KUNCI + '.rusak.terbaru')).toBeNull();
  });

  it('isi yang sama tidak disalin dua kali', () => {
    const s = new MemoryStorage();
    s.setItem(KUNCI, 'pertama');
    keepRawBackup(KUNCI, s);
    expect(keepRawBackup(KUNCI, s)).toBe(false);
    expect(s.getItem(KUNCI + '.rusak.terbaru')).toBeNull();
  });

  it('data rusak berikutnya masuk ke .terbaru dan tidak pernah menimpa salinan pertama', () => {
    const s = new MemoryStorage();
    for (const isi of ['pertama', 'kedua', 'ketiga']) {
      s.setItem(KUNCI, isi);
      keepRawBackup(KUNCI, s);
      keepRawBackup(KUNCI, s); // dibuka dua kali tidak mengubah apa pun
      expect(s.getItem(KUNCI + '.rusak')).toBe('pertama');
    }
    expect(s.getItem(KUNCI + '.rusak.terbaru')).toBe('ketiga');
  });

  it('ruang penuh saat menyalin tidak melempar galat', () => {
    const penuh = new MemoryStorage();
    penuh.setItem(KUNCI, 'x');
    penuh.setItem = () => {
      throw new DOMException('penuh', 'QuotaExceededError');
    };
    expect(keepRawBackup(KUNCI, penuh)).toBe(false);
  });
});
