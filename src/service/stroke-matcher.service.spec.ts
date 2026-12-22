// Tes penilai goresan (port `StrokeMatcher` iOS): bentuk, posisi, arah, dan panjang harus cukup dekat.
import { describe, expect, it } from 'vitest';
import type { Titik } from '@base/entity/kamus.model';
import { aksaraJepang } from '@base/helper/testing/goresan.testing';
import { kamusNyata } from '@base/helper/testing/kamus.testing';
import { PemuatKamus } from '@resolver/kamus.resolver';
import { HanziDB } from './hanzi-db.service';
import { ambilUlang, goresanCocok, goresanSesuai, terlaluPendek } from './stroke-matcher.service';

const t = (x: number, y: number): Titik => ({ x, y });
/** Goresan mendatar dari kiri ke kanan. */
const DATAR = [t(200, 500), t(500, 500), t(800, 500)];
const geser = (p: readonly Titik[], dx: number, dy: number): Titik[] => p.map((a) => t(a.x + dx, a.y + dy));

describe('ambilUlang', () => {
  it('membagi garis menjadi titik berjarak sama', () => {
    expect(ambilUlang([t(0, 0), t(10, 0)], 3)).toEqual([t(0, 0), t(5, 0), t(10, 0)]);
    expect(ambilUlang([t(2, 2)], 3)).toEqual([t(2, 2), t(2, 2), t(2, 2)]);
    expect(ambilUlang([], 2)).toEqual([t(0, 0), t(0, 0)]);
    expect(ambilUlang([t(1, 1), t(1, 1)], 2)).toEqual([t(1, 1), t(1, 1)]);
  });
});

describe('goresanCocok', () => {
  it('menerima goresan yang sama atau sedikit meleset', () => {
    expect(goresanCocok(DATAR, DATAR)).toBe(true);
    expect(goresanCocok(geser(DATAR, 60, 90), DATAR)).toBe(true);
  });

  it('menolak arah terbalik, tempat yang jauh, terlalu pendek, atau terlalu panjang', () => {
    expect(goresanCocok([...DATAR].reverse(), DATAR)).toBe(false);
    expect(goresanCocok(geser(DATAR, 0, 350), DATAR)).toBe(false);
    expect(goresanCocok([t(200, 500), t(215, 500)], DATAR)).toBe(false);
    expect(goresanCocok([t(200, 500)], DATAR)).toBe(false);
    const zigzag = Array.from({ length: 12 }, (_, i) => t(200 + i * 55, i % 2 ? 380 : 620));
    expect(goresanCocok(zigzag, DATAR)).toBe(false);
  });

  it('median asli sebuah aksara lolos terhadap dirinya sendiri dan tidak terhadap goresan lain', async () => {
    const data = (await new HanziDB(new PemuatKamus(kamusNyata), false).strokes('永'))!;
    for (const g of data.medians) expect(goresanCocok(g, g)).toBe(true);
    expect(goresanCocok(data.medians[0]!, data.medians[data.medians.length - 1]!)).toBe(false);
  });

  it('menolak goresan pendek yang arahnya terbalik; titik yang sangat pendek bebas arah', () => {
    for (const panjang of [41, 60, 100, 119]) {
      const pendek = [t(500, 500), t(500 + panjang * 0.7, 500 + panjang * 0.714)];
      expect(goresanCocok(pendek, pendek), `${panjang}`).toBe(true);
      expect(goresanCocok([...pendek].reverse(), pendek), `${panjang}`).toBe(false);
    }
    const titik = [t(500, 500), t(530, 500)];
    expect(goresanCocok([...titik].reverse(), titik)).toBe(true);
  });

  it('goresan lingkaran (handakuten) lolos walau awal dan akhirnya bertemu', () => {
    const bulat = aksaraJepang().filter((a) => 'ぱぴぷぺぽパピプペポ'.includes(a.ch));
    expect(bulat).toHaveLength(10);
    for (const { ch, medians } of bulat) {
      const lingkaran = medians[medians.length - 1]!;
      expect(goresanCocok(lingkaran, lingkaran), ch).toBe(true);
      expect(goresanCocok(geser(lingkaran, 30, -30), lingkaran), ch).toBe(true);
      // Garis lurus di tempat lain tetap ditolak.
      expect(goresanCocok(DATAR, lingkaran), ch).toBe(false);
    }
  });
});

describe('goresanSesuai', () => {
  it('menolak goresan yang lebih cocok dengan goresan lain yang belum dibuat (urutan salah)', async () => {
    const hanzi = new HanziDB(new PemuatKamus(kamusNyata), false);
    const aksara = [
      ...await Promise.all(['学', '国', '目'].map(async (ch) => ({ ch, medians: (await hanzi.strokes(ch))!.medians }))),
      ...aksaraJepang().filter((a) => a.ch === 'き' || a.ch === 'ま'),
    ];
    expect(aksara).toHaveLength(5);
    for (const { ch, medians } of aksara) {
      medians.forEach((m, i) => expect(goresanSesuai(m, medians, i), `${ch}${i + 1}`).toBe(true));
      medians.slice(1).forEach((m, i) => expect(goresanSesuai(m, medians, i), `${ch}: ${i + 2} dulu`).toBe(false));
    }
  });

  it('goresan yang hampir sama dengan goresan sesudahnya, atau agak bergeser ke sana, tetap diterima', () => {
    const tiga = [DATAR, geser(DATAR, 0, 150)];
    expect(goresanSesuai(geser(DATAR, 0, 90), tiga, 0)).toBe(true);
    expect(goresanSesuai(geser(DATAR, 0, 120), tiga, 0)).toBe(false);
    expect(goresanSesuai(DATAR, [DATAR, DATAR], 0)).toBe(true);
    expect(goresanSesuai(DATAR, tiga, 2)).toBe(false);
  });
});

describe('median rusak atau sangat pendek', () => {
  it('黧 goresan 1 dan 瀝 goresan 6 bisa dilatih: persis median atau mengikuti bentuk yang terlihat', async () => {
    const hanzi = new HanziDB(new PemuatKamus(kamusNyata), false);
    // Garis yang mengikuti bentuk goresan di layar (jauh lebih panjang daripada mediannya).
    for (const [ch, i, bentuk] of [['黧', 0, [t(490, 100), t(370, 140), t(245, 190)]], ['瀝', 5, [t(610, 270), t(530, 315), t(450, 357)]]] as const) {
      const { medians } = (await hanzi.strokes(ch))!;
      const m = medians[i]!;
      expect(terlaluPendek(m, m), ch).toBe(false);
      expect(goresanSesuai(m, medians, i), ch).toBe(true);
      expect(goresanSesuai(bentuk, medians, i), ch).toBe(true);
      expect(goresanSesuai([...bentuk].reverse(), medians, i), ch).toBe(true);
      expect(goresanSesuai(geser(bentuk, 0, 500), medians, i), ch).toBe(false);
    }
  });

  it('goresan sepanjang sentuhan tetap diabaikan pada median biasa', () => {
    expect(terlaluPendek([t(200, 500), t(215, 500)], DATAR)).toBe(true);
    expect(terlaluPendek([t(200, 500), t(221, 500)], DATAR)).toBe(false);
  });
});
