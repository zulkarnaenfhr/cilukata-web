// Tes berkas cadangan: bentuk hasil ekspor, pemulihan lewat ProgressStore, dan semua jalur galat impor.
import { describe, expect, it } from 'vitest';
import { MemoryStorage } from '@base/security/storage.service';
import {
  BATAS_BYTE_CADANGAN, buatCadangan, FORMAT_CADANGAN, namaBerkasCadangan, PENANDA_CADANGAN, periksaCadangan, teksCadangan,
} from './backup.service';
import { defaultProgress, ProgressStore } from './progress-store.service';

/** Kemajuan contoh: dua pelajaran selesai, XP, nama, dan satu pengaturan diubah. */
function kemajuanContoh(): ProgressStore {
  const p = new ProgressStore({ storage: new MemoryStorage(), clock: () => new Date(2026, 11, 21, 10), timeZone: () => 'Asia/Jakarta' });
  p.finish({ id: 'b1-u1-l1' }, 15);
  p.finish({ id: 'b1-u1-l2' }, 10);
  p.setUserName('Rani');
  p.setChineseName('兰');
  p.setShowPinyin(false);
  return p;
}

describe('buat dan baca cadangan', () => {
  it('ekspor lalu impor mengembalikan kemajuan yang sama', () => {
    const asal = kemajuanContoh();
    const teks = teksCadangan(buatCadangan(asal.snapshot(), new Date(2026, 11, 21, 10)));
    const hasil = periksaCadangan(teks);
    expect(hasil.ok).toBe(true);
    if (!hasil.ok) return;
    const tujuan = new ProgressStore({ storage: new MemoryStorage() });
    tujuan.replaceAll(hasil.cadangan.kemajuan);
    expect(tujuan.snapshot()).toEqual(asal.snapshot());
    expect(tujuan.xp).toBe(25);
    expect(tujuan.userName).toBe('Rani');
    expect(tujuan.showPinyin).toBe(false);
  });

  it('berkas memuat penanda, format, dan tanggal; tanpa pilihan mode', () => {
    const c = buatCadangan(kemajuanContoh().snapshot(), new Date('2026-12-21T03:00:00Z'));
    expect(c.aplikasi).toBe('cilukata-web');
    expect(c.format).toBe(FORMAT_CADANGAN);
    expect(c.dibuat).toBe('2026-12-21T03:00:00.000Z');
    expect(Object.keys(c).sort()).toEqual(['aplikasi', 'dibuat', 'format', 'kemajuan']);
  });

  it('nama berkas memakai tanggal lokal', () => {
    expect(namaBerkasCadangan(new Date(2026, 0, 5, 23, 59))).toBe('cilukata-cadangan-2026-01-05.json');
  });

  it('snapshot adalah salinan: mengubahnya tidak mengubah kemajuan', () => {
    const p = kemajuanContoh();
    const s = p.snapshot();
    s.xp = 9999;
    s.completed['x'] = 3;
    expect(p.xp).toBe(25);
    expect(p.timesCompleted({ id: 'x' })).toBe(0);
  });

  it('replaceAll menyimpan ke penyimpanan dan memberi tahu layar', () => {
    const simpan = new MemoryStorage();
    const p = new ProgressStore({ storage: simpan });
    let dipanggil = 0;
    p.subscribe(() => { dipanggil++; });
    p.replaceAll(kemajuanContoh().snapshot());
    expect(dipanggil).toBe(1);
    expect(new ProgressStore({ storage: simpan }).xp).toBe(25);
  });
});

describe('galat impor', () => {
  /** Cadangan benar sebagai objek, untuk dirusak per tes. */
  const dasar = (): Record<string, unknown> => JSON.parse(teksCadangan(buatCadangan(kemajuanContoh().snapshot())));
  const alasan = (teks: string, ukuran?: number): string | null => {
    const h = periksaCadangan(teks, ukuran);
    return h.ok ? null : h.alasan;
  };

  it('bukan JSON', () => {
    expect(alasan('ini bukan json')).toBe('bukan-json');
    expect(alasan('')).toBe('bukan-json');
  });

  it('JSON yang bukan cadangan Cilukata', () => {
    expect(alasan('[]')).toBe('bukan-cadangan');
    expect(alasan('42')).toBe('bukan-cadangan');
    expect(alasan('null')).toBe('bukan-cadangan');
    expect(alasan('{"xp": 10}')).toBe('bukan-cadangan');
    expect(alasan(JSON.stringify({ ...dasar(), aplikasi: 'lain' }))).toBe('bukan-cadangan');
    expect(alasan(JSON.stringify({ ...dasar(), format: '1' }))).toBe('bukan-cadangan');
  });

  it('format dari versi aplikasi yang lebih baru', () => {
    expect(alasan(JSON.stringify({ ...dasar(), format: FORMAT_CADANGAN + 1 }))).toBe('lebih-baru');
  });

  it('format tidak masuk akal', () => {
    expect(alasan(JSON.stringify({ ...dasar(), format: 0 }))).toBe('rusak');
    expect(alasan(JSON.stringify({ ...dasar(), format: 1.5 }))).toBe('rusak');
  });

  it('isi kemajuan rusak', () => {
    expect(alasan(JSON.stringify({ ...dasar(), kemajuan: null }))).toBe('rusak');
    expect(alasan(JSON.stringify({ ...dasar(), kemajuan: { xp: -5 } }))).toBe('rusak');
    expect(alasan(JSON.stringify({ ...dasar(), kemajuan: { completed: { a: 'banyak' } } }))).toBe('rusak');
    expect(alasan(JSON.stringify({ ...dasar(), kemajuan: { lastStudyKey: 'kemarin' } }))).toBe('rusak');
  });

  it('terlalu besar ditolak sebelum dibaca', () => {
    expect(alasan(teksCadangan(buatCadangan(kemajuanContoh().snapshot())), BATAS_BYTE_CADANGAN + 1)).toBe('terlalu-besar');
  });

  it('kolom yang kurang dilengkapi nilai bawaan (cadangan dari versi lama)', () => {
    const h = periksaCadangan(JSON.stringify({ aplikasi: 'cilukata-web', format: 1, kemajuan: { xp: 40, completed: { a: 1 } } }));
    expect(h.ok).toBe(true);
    if (!h.ok) return;
    expect(h.cadangan.kemajuan.xp).toBe(40);
    expect(h.cadangan.kemajuan.dailyGoal).toBe(30);
    expect(h.cadangan.kemajuan.showPinyin).toBe(true);
    expect(h.cadangan.dibuat).toBe('');
  });
});

describe('cadangan: catatan latihan menulis', () => {
  const pustaka = { writing: { 好: { practiced: 2, bestRecall: 0, last: '2026-12-21T00:00:00.000Z' } } };
  const kemajuan = new ProgressStore({ storage: new MemoryStorage() }).snapshot();

  it('ikut diekspor dan dibaca kembali; cadangan lama tanpa catatan tetap diterima', () => {
    const baru = periksaCadangan(teksCadangan(buatCadangan(kemajuan, new Date(), pustaka)));
    expect(baru.ok && baru.cadangan.pustaka).toEqual(pustaka);
    const lama = periksaCadangan(teksCadangan(buatCadangan(kemajuan)));
    expect(lama.ok && lama.cadangan.pustaka).toBeUndefined();
  });

  it('catatan berbentuk salah ditolak sebagai rusak', () => {
    const teks = JSON.stringify({ ...buatCadangan(kemajuan), pustaka: 'x' });
    expect(periksaCadangan(teks)).toEqual({ ok: false, alasan: 'rusak' });
  });
});

describe('cadangan: kartu hafalan', () => {
  const kartu = { word: '人', py: 'rén', meaning: 'orang', box: 2, due: 5, added: 1, reviews: 3, lapses: 1, asal: 'materi' as const };

  it('kartu ikut diekspor dan dibaca lagi utuh', () => {
    const teks = teksCadangan(buatCadangan(defaultProgress(), new Date(), { writing: {}, cards: { '人|rén': kartu } }));
    const hasil = periksaCadangan(teks);
    expect(hasil.ok && hasil.cadangan.pustaka?.cards).toEqual({ '人|rén': kartu });
  });

  it('cadangan lama tanpa kartu tetap tanpa kolom cards, jadi kartu yang ada tidak terhapus', () => {
    const teks = JSON.stringify({ aplikasi: PENANDA_CADANGAN, format: 1, dibuat: '', kemajuan: defaultProgress(), pustaka: { writing: {} } });
    const hasil = periksaCadangan(teks);
    expect(hasil.ok && hasil.cadangan.pustaka).toEqual({ writing: {} });
  });
});
