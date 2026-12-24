// Laporan mingguan: tujuh hari terakhir, kata yang sudah nempel, yang sering salah, dan satu saran.
import { describe, expect, it } from 'vitest';
import { MemoryStorage } from '@base/security/storage.service';
import { ProgressStore } from './progress-store.service';

function toko() {
  let hari = 1;
  const p = new ProgressStore({ storage: new MemoryStorage(), clock: () => new Date(Date.UTC(2026, 11, hari, 5)), timeZone: () => 'Asia/Jakarta' });
  return { p, ke: (n: number) => { hari = n; } };
}

describe('laporan mingguan', () => {
  it('tujuh hari berurutan, hari ini paling kanan; yang lebih lama tidak dihitung', () => {
    const { p, ke } = toko();
    ke(1); p.addXP(99);
    ke(5); p.addXP(20); p.noteAnswer('zh:a', false);
    ke(10); p.addXP(10);
    const l = p.laporanMingguan();
    expect(l.hari.map((h) => h.tanggal)).toEqual(['2026-12-04', '2026-12-05', '2026-12-06', '2026-12-07', '2026-12-08', '2026-12-09', '2026-12-10']);
    expect([l.xp, l.hariBelajar, l.salah, l.kata, l.disimak]).toEqual([30, 2, 1, 0, 0]);
  });

  it('saran: buku kesalahan dulu, lalu rutin, lalu menyimak, lalu Video Call', () => {
    const { p, ke } = toko();
    ke(10);
    expect(p.laporanMingguan().saran).toBe('rutin');
    for (const d of [7, 8, 9, 10]) { ke(d); p.addXP(10); }
    expect(p.laporanMingguan().saran).toBe('simak');
    p.catatSimak('u1l1');
    expect(p.laporanMingguan().saran).toBe('panggilan');
    for (let i = 0; i < 5; i++) p.noteAnswer(`zh:${i}`, false);
    expect(p.laporanMingguan().saran).toBe('buku');
  });
});
