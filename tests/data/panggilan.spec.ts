// @vitest-environment node
// Tes isi data Video Call: cerita panjang (salinan iOS), panggilan.json (hasil ekstrak kode Swift),
// dan saringan Mode Anak untuk semua naskah yang bisa dilihat anak.
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { ceritaNyata, panggilanNyata } from '@base/helper/testing/panggilan.testing';
import { materiNyata } from '@base/helper/testing/materi.testing';
import { JUMLAH_BABAK } from '@base/entity/panggilan.model';
import { ContentFilter } from '@service/content-filter.service';
import { buangBlokAI } from '../../tools/ekstrak-panggilan.mjs';

const data = panggilanNyata();
const cerita = ceritaNyata();

describe('cerita panjang (cerita_vc.json)', () => {
  it('lima cerita, tiap cerita lima babak, tiap babak sembilan kalimat bergantian dibuka tokoh', () => {
    expect(Object.keys(cerita).sort()).toEqual(['b14', 'b2', 'b4', 'b8', 'b9']);
    for (const [id, c] of Object.entries(cerita)) {
      expect(c.babak, id).toHaveLength(JUMLAH_BABAK);
      for (const b of c.babak) {
        expect(b.baris.map((l) => l.speaker), `${id} ${b.judul}`).toEqual(['tokoh', 'pelajar', 'tokoh', 'pelajar', 'tokoh', 'pelajar', 'tokoh', 'pelajar', 'tokoh']);
        for (const l of b.baris) expect(l.hz && l.py && l.id, `${id} ${l.hz}`).toBeTruthy();
      }
    }
  });

  it('lolos saringan Mode Anak (Hanzi, pinyin, arti, dan judul)', () => {
    const teks = Object.values(cerita).flatMap((c) => [c.judul, ...c.babak.flatMap((b) => [b.judul, ...b.baris.flatMap((l) => [l.hz, l.py, l.id])])]);
    expect(teks.filter((t) => ContentFilter.hasTrigger(t))).toEqual([]);
  });
});

describe('panggilan.json (diekstrak dari kode Swift)', () => {
  it('mencatat commit dan hash tiap berkas Swift sumber', () => {
    const asal = (data as unknown as { asal: { commit: string; berkas: { dari: string; sha256: string }[] } }).asal;
    expect(asal.commit).toMatch(/^[0-9a-f]{40}$/);
    expect(asal.berkas.length).toBeGreaterThanOrEqual(13);
    for (const b of asal.berkas) expect(b.sha256, b.dari).toMatch(/^[0-9a-f]{64}$/);
  });

  it('jumlah tokoh, cerita Inggris, pertanyaan, dan adegan sama dengan di iOS', () => {
    expect(data.tokoh.mandarin.map((t) => t.id)).toEqual(['wangming', 'lina', 'zhang', 'panda']);
    expect(data.tokoh.english.map((t) => t.id)).toEqual(['jake', 'emma', 'brown', 'panda-en']);
    expect(data.ceritaInggris).toHaveLength(8);
    expect(data.obrolan.pertanyaan).toHaveLength(12);
    const adegan = (data as unknown as { adegan: { mandarin: object; english: object } }).adegan;
    expect(Object.keys(adegan.mandarin)).toHaveLength(60);
    expect(Object.keys(adegan.english)).toHaveLength(44);
  });

  it('topik bercerita lolos saringan Mode Anak (anak juga melihatnya, sama dengan iOS)', () => {
    const teks = data.ceritaInggris.flatMap((c) => [c.judul, c.kemampuan, c.pembuka.hz, c.pembuka.id, c.penutup.hz, c.penutup.id,
      ...c.langkah.flatMap((l) => [l.tanya.hz, l.tanya.id, l.petunjuk, l.contoh.hz, l.contoh.id, l.lain.hz, l.lain.id, l.tanggapan.hz, l.tanggapan.id])]);
    expect(teks.filter((t) => ContentFilter.hasTrigger(t))).toEqual([]);
  });

  it('setiap tokoh Mandarin punya data diri untuk obrolan bebas', () => {
    for (const t of data.tokoh.mandarin) expect(Object.keys(data.obrolan.fakta[t.id] ?? {}), t.id).toHaveLength(10);
  });

  it('nama pelajar asli tertulis sebagai "Āndí" di pinyin supaya bisa diganti', () => {
    const teks = JSON.stringify(data);
    expect(teks).toContain('Āndí');
    expect(teks.toLowerCase()).not.toContain('ān dí');
  });

  it('skrip ekstrak membuang blok AI Apple dan mempertahankan cabang lainnya', () => {
    const sumber = ['a', '#if canImport(FoundationModels)', 'ai', '#if DEBUG', 'x', '#endif', '#else', 'bukan', '#endif', '#if DEBUG', 'd', '#endif', 'b'].join('\n');
    expect(buangBlokAI(sumber).split('\n')).toEqual(['a', 'bukan', '#if DEBUG', 'd', '#endif', 'b']);
  });

  it('materi Mandarin punya percakapan untuk tiap unit bercerita panjang', () => {
    const unit = materiNyata('mandarin').sections.flatMap((s) => s.units).map((u) => u.id);
    for (const id of Object.keys(cerita)) expect(unit, id).toContain(id);
  });

  it('salinan cerita_vc.json sama dengan yang dicatat di ASAL.json', () => {
    const akar = path.join(process.cwd(), 'public', 'data');
    const asal = JSON.parse(fs.readFileSync(path.join(akar, 'ASAL.json'), 'utf8')) as { berkas: { ke: string; sha256: string }[] };
    const catatan = asal.berkas.find((b) => b.ke === 'public/data/cerita_vc.json')!;
    expect(createHash('sha256').update(fs.readFileSync(path.join(akar, 'cerita_vc.json'))).digest('hex')).toBe(catatan.sha256);
  });
});
