// Tes plugin PWA (`tools/pwa-plugin.mjs`): berkas mana yang disimpan offline, nomor versi, dan sw.js yang dihasilkan.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { daftarBerkas, DATA_OFFLINE, hitungVersi, isiKerangka, perluOffline, tulisServiceWorker } from '../../tools/pwa-plugin.mjs';

const dibuat: string[] = [];

/** Folder hasil build tiruan berisi berkas-berkas contoh. */
function folderContoh(berkas: Record<string, string>): string {
  const folder = fs.mkdtempSync(path.join(os.tmpdir(), 'cilukata-pwa-'));
  dibuat.push(folder);
  for (const [jalur, isi] of Object.entries(berkas)) {
    fs.mkdirSync(path.dirname(path.join(folder, jalur)), { recursive: true });
    fs.writeFileSync(path.join(folder, jalur), isi);
  }
  return folder;
}
afterEach(() => { for (const f of dibuat.splice(0)) fs.rmSync(f, { recursive: true, force: true }); });

describe('perluOffline', () => {
  it('kerangka, manifest, aset, ikon, efek suara, dan materi yang dipakai disimpan', () => {
    for (const j of ['index.html', 'manifest.webmanifest', 'assets/index-abc.js', 'assets/index-abc.css', 'icons/ikon-192.png', 'icons/ikon.svg', 'sounds/correct.wav', ...DATA_OFFLINE]) {
      expect(perluOffline(j), j).toBe(true);
    }
  });

  it('peta sumber, sw.js, berkas tersembunyi, dan data lain tidak disimpan', () => {
    for (const j of ['assets/index-abc.js.map', 'sw.js', 'data/.gitkeep', 'data/ASAL.json', 'data/05-daftar-saring-anak.txt', 'data/kamus_anak.json', 'lain.txt', 'assets/.DS_Store', '_headers']) {
      expect(perluOffline(j), j).toBe(false);
    }
  });
});

describe('versi dan daftar', () => {
  it('daftar berkas rekursif, bergaris miring, dan terurut', () => {
    const f = folderContoh({ 'b.txt': '1', 'a/z.txt': '2', 'a/b/c.txt': '3' });
    expect(daftarBerkas(f)).toEqual(['a/b/c.txt', 'a/z.txt', 'b.txt']);
  });

  it('versi sama untuk isi yang sama, berubah bila satu berkas berubah atau nama berubah', () => {
    const isi = { 'index.html': '<html>', 'assets/a.js': 'a' };
    const satu = folderContoh(isi);
    const dua = folderContoh(isi);
    const daftar = ['assets/a.js', 'index.html'];
    expect(hitungVersi(satu, daftar)).toBe(hitungVersi(dua, daftar));
    expect(hitungVersi(satu, daftar)).toMatch(/^[0-9a-f]{12}$/);
    expect(hitungVersi(folderContoh({ ...isi, 'assets/a.js': 'b' }), daftar)).not.toBe(hitungVersi(satu, daftar));
    expect(hitungVersi(folderContoh({ 'index.html': '<html>', 'assets/b.js': 'a' }), ['assets/b.js', 'index.html'])).not.toBe(hitungVersi(satu, daftar));
  });
});

describe('sw.js yang dihasilkan', () => {
  it('menulis sw.js berisi versi dan hanya berkas yang perlu offline', () => {
    const f = folderContoh({
      'index.html': '<html>', 'manifest.webmanifest': '{}', 'assets/a.js': 'a', 'assets/a.js.map': 'peta',
      'data/course.json': '{}', 'data/ASAL.json': '{}', 'sounds/x.wav': 'w', 'icons/i.png': 'p',
    });
    const { versi, daftar } = tulisServiceWorker(f);
    expect(daftar).toEqual(['assets/a.js', 'data/course.json', 'icons/i.png', 'index.html', 'manifest.webmanifest', 'sounds/x.wav']);
    const sw = fs.readFileSync(path.join(f, 'sw.js'), 'utf8');
    expect(sw).toContain(`const VERSI = '${versi}';`);
    expect(sw).not.toContain('__VERSI__');
    expect(sw).not.toContain('__DAFTAR__');
    expect(sw).toContain('"assets/a.js"');
    expect(sw).not.toContain('ASAL.json');
    // sw.js tidak ikut daftarnya sendiri bila dibangun dua kali (versi tetap).
    expect(tulisServiceWorker(f).versi).toBe(versi);
  });

  it('kerangka tanpa penanda ditolak', () => {
    expect(() => isiKerangka('const x = 1;', 'v', [])).toThrow('penanda');
  });
});

describe('materi tingkat lanjut', () => {
  it('berkas per tingkat tidak ikut pra-simpan (disimpan saat dipakai)', () => {
    expect(DATA_OFFLINE).toContain('data/course_ja.json');
    for (const j of ['data/course_ja_n4.json', 'data/course_ja_n1.json']) expect(perluOffline(j), j).toBe(false);
  });
});
