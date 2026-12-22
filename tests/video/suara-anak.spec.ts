// @vitest-environment node
// Tes perakit video anak (versi 3): pembacaan suara narasi WAV, lama adegan mengikuti suara, musik yang mengecil,
// dan naskah (daftar narasi, durasi video, klaim yang dilarang).
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';
import { tulisSuara } from '../../tools/video/susun-anak.mjs';
import { PROMOSI_ANAK, TUTORIAL_ANAK, NARASI } from '../../tools/video/naskah-anak.mjs';
import { LAJU, amplopMusik, bacaSuara, durasiAdegan, hamparkan, muatSuara, periksaSuara } from '../../tools/video/suara-anak.mjs';

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'uji-suara-'));
afterAll(() => fs.rmSync(dir, { recursive: true, force: true }));

/** Membuat WAV sederhana: PCM 16-bit (format 1) atau float 32-bit (format 3). */
function wav(berkas: string, detik: number, laju: number, kanal: number, format: 1 | 3) {
  const n = Math.round(detik * laju), byte = format === 1 ? 2 : 4;
  const data = Buffer.alloc(n * kanal * byte);
  for (let i = 0; i < n; i += 1) for (let c = 0; c < kanal; c += 1) {
    if (format === 1) data.writeInt16LE(16384, (i * kanal + c) * 2); else data.writeFloatLE(0.5, (i * kanal + c) * 4);
  }
  const k = Buffer.alloc(44);
  k.write('RIFF'); k.writeUInt32LE(36 + data.length, 4); k.write('WAVEfmt ', 8); k.writeUInt32LE(16, 16);
  k.writeUInt16LE(format, 20); k.writeUInt16LE(kanal, 22); k.writeUInt32LE(laju, 24); k.writeUInt32LE(laju * kanal * byte, 28);
  k.writeUInt16LE(kanal * byte, 32); k.writeUInt16LE(byte * 8, 34); k.write('data', 36); k.writeUInt32LE(data.length, 40);
  fs.writeFileSync(berkas, Buffer.concat([k, data]));
}

describe('membaca suara narasi', () => {
  it('PCM 16-bit 24 kHz mono diubah ke 44,1 kHz dengan lama yang sama', () => {
    wav(path.join(dir, 'a.wav'), 2, 24000, 1, 1);
    const s = bacaSuara(path.join(dir, 'a.wav'));
    expect(s.length / LAJU).toBeCloseTo(2, 2);
    expect(s[1000]).toBeCloseTo(0.5, 2);
  });
  it('float 32-bit dua kanal dijadikan satu kanal', () => {
    wav(path.join(dir, 'b.wav'), 1, 48000, 2, 3);
    const s = bacaSuara(path.join(dir, 'b.wav'));
    expect(s.length / LAJU).toBeCloseTo(1, 2);
    expect(s[500]).toBeCloseTo(0.5, 3);
  });
  it('berkas rusak digagalkan dengan menyebut namanya', () => {
    fs.writeFileSync(path.join(dir, 'rusak.wav'), 'bukan suara');
    expect(() => bacaSuara(path.join(dir, 'rusak.wav'))).toThrow(/rusak\.wav/);
  });
  it('hanya memuat adegan yang punya berkas; folder yang tidak ada berarti tanpa suara', () => {
    wav(path.join(dir, 'adegan-1.wav'), 1, 24000, 1, 1);
    const m = muatSuara(dir, ['adegan-1', 'adegan-2']);
    expect([...m.keys()]).toEqual(['adegan-1']);
    expect(muatSuara(path.join(dir, 'tidak-ada'), ['adegan-1']).size).toBe(0);
  });
});

describe('pemeriksaan suara jadi', () => {
  /** WAV 16-bit mono 24 kHz dari daftar [detik, amplitudo]. */
  const bunyi = (nama: string, ...bagian: [number, number][]) => {
    const contoh = bagian.flatMap(([d, a]) => Array.from({ length: Math.round(d * 24000) }, (_, i) => Math.sin(i / 8) * a));
    const berkas = path.join(dir, nama);
    wav(berkas, contoh.length / 24000, 24000, 1, 1);
    const b = fs.readFileSync(berkas);
    contoh.forEach((v, i) => b.writeInt16LE(Math.round(v * 32000), 44 + i * 2));
    fs.writeFileSync(berkas, b);
    return berkas;
  };
  const kalimat = 'one two three four five six';
  it('suara wajar dengan hening di ujung lolos', () => {
    expect(periksaSuara(bunyi('wajar.wav', [2, 0.5], [0.3, 0]), kalimat).salah).toEqual([]);
  });
  it('hening, terlalu pendek, atau terpotong di tengah bunyi ditolak', () => {
    expect(periksaSuara(bunyi('hening.wav', [2, 0]), kalimat).salah.join()).toMatch(/hening/);
    expect(periksaSuara(bunyi('pendek.wav', [0.5, 0.5], [0.1, 0]), kalimat).salah.join()).toMatch(/pendek/);
    expect(periksaSuara(bunyi('potong.wav', [2, 0.5]), kalimat).salah.join()).toMatch(/terpotong/);
  });
});

describe('lama adegan', () => {
  const a = { id: 'x', durasi: 8 };
  it('tanpa suara memakai durasi naskah', () => expect(durasiAdegan(a, null)).toBe(8));
  it('suara panjang memanjangkan adegan (jeda awal + suara + ekor)', () => {
    expect(durasiAdegan(a, 10)).toBeCloseTo(0.35 + 10 + 0.7);
    expect(durasiAdegan({ ...a, ekor: 3.2 }, 10)).toBeCloseTo(0.35 + 10 + 3.2);
  });
  it('suara pendek memendekkan adegan, tetapi tidak di bawah batas terpendek', () => {
    expect(durasiAdegan(a, 6)).toBeCloseTo(0.35 + 6 + 0.7);
    expect(durasiAdegan(a, 1)).toBeCloseTo(8 * 0.8);
    expect(durasiAdegan({ ...a, minimum: 7.5 }, 1)).toBeCloseTo(7.5);
  });
  it('garis waktu mengikuti suara: adegan berikutnya bergeser dan skalanya tercatat', () => {
    const naskah = [{ id: 'satu', durasi: 4 }, { id: 'dua', durasi: 4 }];
    const g = hamparkan(naskah, new Map([['satu', new Float32Array(LAJU * 7)]]));
    expect(g.adegan[0]!.lama).toBeCloseTo(8.05);
    expect(g.adegan[0]!.skala).toBeCloseTo(8.05 / 4);
    expect(g.adegan[1]!.mulai).toBeCloseTo(8.05);
    expect(g.durasi).toBeCloseTo(12.05);
    expect(g.narasi).toEqual([expect.objectContaining({ t: 0.35, lama: 7 })]);
  });
});

describe('musik mengecil saat narasi', () => {
  const g = amplopMusik(LAJU * 6, [{ t: 2, lama: 2 }], 0.3);
  const pada = (detik: number) => g[Math.round(detik * LAJU)]!;
  it('penuh di luar narasi, kecil selama narasi', () => {
    expect(pada(0.5)).toBe(1);
    expect(pada(3)).toBeCloseTo(0.3);
    expect(pada(5.5)).toBe(1);
  });
  it('turun dan naik bertahap, tanpa loncatan', () => {
    let loncat = 0;
    for (let i = 1; i < g.length; i += 1) loncat = Math.max(loncat, Math.abs(g[i]! - g[i - 1]!));
    expect(loncat).toBeLessThan(0.001);
    expect(pada(1.85)).toBeGreaterThan(0.3);
    expect(pada(1.85)).toBeLessThan(1);
  });
  it('tanpa narasi musik tetap penuh', () => expect(Math.min(...amplopMusik(1000, [], 0.3))).toBe(1));
});

describe('campuran suara video', () => {
  it('narasi pelan atau keras sama-sama jauh di atas musik, dan puncaknya tidak pecah', () => {
    const narasi = [0.05, 0.9].map((a, i) => ({ id: `baris-${i}`, t: 2 + i * 3, lama: 2, data: Float32Array.from({ length: LAJU * 2 }, (_, n) => Math.sin(n / 30) * a) }));
    const berkas = path.join(dir, 'campur.wav');
    const ukur: { id: string; narasiDb: number; selisihDb: number }[] = tulisSuara({ bagian: [{ t: 0, nama: 'A' }], bunyi: [], narasi }, 10, berkas);
    expect(ukur.map((u) => u.id)).toEqual(['baris-0', 'baris-1']);
    for (const u of ukur) expect(u.selisihDb).toBeGreaterThan(12);
    expect(Math.abs(ukur[0]!.narasiDb - ukur[1]!.narasiDb)).toBeLessThan(1);
    expect(bacaSuara(berkas).reduce((m, v) => Math.max(m, Math.abs(v)), 0)).toBeLessThan(0.93);
  });
});

describe('naskah video anak', () => {
  const semua = [...PROMOSI_ANAK, ...TUTORIAL_ANAK];
  const jumlah = (n: { durasi: number }[]) => n.reduce((j, a) => j + a.durasi, 0);
  it('promosi paling lama 110 detik dan tutorial 270 detik', () => {
    expect(jumlah(PROMOSI_ANAK)).toBeGreaterThanOrEqual(75);
    expect(jumlah(PROMOSI_ANAK)).toBeLessThanOrEqual(110);
    expect(jumlah(TUTORIAL_ANAK)).toBeGreaterThanOrEqual(180);
    expect(jumlah(TUTORIAL_ANAK)).toBeLessThanOrEqual(270);
  });
  it('menyebut tombol dengan nama Inggrisnya dan menunjukkan pilihan bahasa di kedua video', () => {
    const teks = JSON.stringify([NARASI, semua]);
    for (const kata of [/Periksa/, /Lanjut/, /\bAnak\b/, /Kamus/, /Bantuan/]) expect(teks).not.toMatch(kata);
    for (const video of [PROMOSI_ANAK, TUTORIAL_ANAK]) expect(video.filter((a: { id: string }) => a.id.endsWith('-tampilan'))).toHaveLength(1);
  });
  it('kata asing dibacakan lewat ejaan fonetik, teks layarnya tetap asli', () => {
    for (const n of NARASI as { id: string; teks: string; ucapan?: string }[]) {
      if (/\b(Neko|Inu|ping guo|cilukata|pinyin)\b/.test(n.teks)) expect(n.ucapan, n.id).toBeTruthy();
      expect(n.ucapan ?? '', n.id).not.toMatch(/\b(Neko|Inu|ping guo|cilukata|pinyin)\b/);
    }
  });
  it('tiap adegan punya tepat satu baris narasi bersuara perempuan atau laki', () => {
    expect(new Set(semua.map((a) => a.id)).size).toBe(semua.length);
    expect(NARASI.map((n: { id: string }) => n.id).sort()).toEqual(semua.map((a) => a.id).sort());
    for (const n of NARASI) expect(['perempuan', 'laki']).toContain(n.suara);
  });
  it('narasi muat dalam durasi naskah dengan kecepatan bicara untuk anak (2,5 kata per detik)', () => {
    for (const a of semua) {
      const n = NARASI.find((x: { id: string }) => x.id === a.id)!;
      expect(n.teks.trim().split(/\s+/).length / 2.5 + 0.8, a.id).toBeLessThanOrEqual(a.durasi);
    }
  });
  it('potongan layar tiap adegan pas dengan lamanya', () => {
    for (const a of semua as { id: string; durasi: number; layar?: { durasi: number }[]; layarDari?: number; layarSampai?: number }[]) {
      if (!a.layar) continue;
      const akhir = a.layar.reduce((j, p) => j + p.durasi, a.layarDari ?? 0);
      expect(akhir, a.id).toBeCloseTo(a.layarSampai ?? a.durasi, 3);
    }
  });
  it('tidak ada klaim yang dilarang dan tidak ada merek lain', () => {
    const teks = JSON.stringify([NARASI, semua]).toLowerCase();
    for (const kata of [/windows/, /android/, /free forever/, /for free/, /\busers\b/, /million/, /rating/, /reviews/, /testimon/, /fluent/, /duolingo/, /tiktok/, /youtube/, /offline/]) {
      expect(teks).not.toMatch(kata);
    }
  });
});
