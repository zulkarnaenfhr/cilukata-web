// @vitest-environment node
// Tes potongan kamus di public/data/kamus/ (hasil tools/bangun-kamus.py): jumlah, batas potongan, indeks yang menunjuk
// ke kata yang benar, daftar aman Mode Anak, catatan asal, dan ukuran total. Sumbernya (hanzi.sqlite) tidak dibaca di sini.
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import type { BarisHuruf, BarisKalimat, BarisKata, DaftarHuruf, IndeksKamus } from '@base/entity/kamus.model';
import { polos } from '@base/helper/util/pinyin-cari.util';

const AKAR = path.join(process.cwd(), 'public', 'data', 'kamus');
const baca = <T>(nama: string): T => JSON.parse(fs.readFileSync(path.join(AKAR, nama), 'utf8')) as T;
const nomor = (i: number): string => String(i).padStart(3, '0');
const ukuran = (nama: string): number => fs.statSync(path.join(AKAR, nama)).size;

const indeks = baca<IndeksKamus>('indeks.json');
const py = indeks.py.map((_, i) => baca<BarisKata[]>(`py/${nomor(i)}.json`));
const baris = Array.from({ length: indeks.baris }, (_, i) => baca<BarisKata[]>(`baris/${nomor(i)}.json`));
const semua = baris.flat();

/** Semua berkas di folder kamus, jalur relatif terurut. */
function daftar(folder = AKAR): string[] {
  return fs.readdirSync(folder, { withFileTypes: true })
    .flatMap((e) => (e.isDirectory() ? daftar(path.join(folder, e.name)) : [path.relative(AKAR, path.join(folder, e.name))]))
    .sort();
}

describe('jumlah dan asal', () => {
  it('jumlah kata, huruf, dan kalimat sama dengan hanzi.sqlite di iOS', () => {
    expect(indeks.jumlah).toEqual({ kata: 125264, huruf: 9574, kalimat: 2165 });
  });

  it('ASAL.json mencatat sumber, commit, hash, dan daftar aman yang sama dengan salinan di public/data', () => {
    const asal = baca<{ dari: string; commit: string; sumberSha256: string; sumberUkuran: number; kamusAnakSha256: string; versi: string; jumlah: unknown }>('ASAL.json');
    expect(asal.dari).toBe('MandarinApp/Sources/Resources/hanzi.sqlite');
    expect(asal.commit).toMatch(/^[0-9a-f]{40}$/);
    expect(asal.sumberSha256).toMatch(/^[0-9a-f]{64}$/);
    expect(asal.sumberUkuran).toBeGreaterThan(50_000_000);
    expect(asal.versi).toBe(indeks.versi);
    expect(asal.jumlah).toEqual(indeks.jumlah);
    const anak = fs.readFileSync(path.join(process.cwd(), 'public/data/kamus_anak.json'));
    expect(asal.kamusAnakSha256).toBe(createHash('sha256').update(anak).digest('hex'));
  });

  it('versi = hash isi semua potongan (potongan yang berubah mengganti versi)', () => {
    const h = createHash('sha256');
    for (const n of daftar().filter((x) => x !== 'indeks.json' && x !== 'ASAL.json')) h.update(n).update('\0').update(fs.readFileSync(path.join(AKAR, n))).update('\0');
    expect(indeks.versi).toBe(h.digest('hex').slice(0, 12));
  });

  it('ukuran total aman untuk hosting (batas unggah Vercel Hobby 100 MB) dan tiap potongan kecil', () => {
    const berkas = daftar();
    expect(berkas.reduce((j, n) => j + ukuran(n), 0)).toBeLessThan(65 * 1024 * 1024);
    for (const n of berkas) expect(ukuran(n), n).toBeLessThanOrEqual(400 * 1024);
  });
});

describe('indeks pinyin (py/)', () => {
  it('tiap potongan 100 sampai 300 KB (yang terakhir boleh lebih kecil)', () => {
    indeks.py.slice(0, -1).forEach((_, i) => {
      expect(ukuran(`py/${nomor(i)}.json`), `py/${nomor(i)}`).toBeGreaterThan(100 * 1024);
      expect(ukuran(`py/${nomor(i)}.json`), `py/${nomor(i)}`).toBeLessThanOrEqual(300 * 1024);
    });
  });

  it('terurut menurut pinyin polos, kunci pertama cocok, dan pinyin yang sama tidak terbelah', () => {
    let sebelum = '';
    py.forEach((potongan, i) => {
      expect(polos(potongan[0]![3])).toBe(indeks.py[i]);
      if (i > 0) expect(indeks.py[i]! > sebelum).toBe(true);
      for (const b of potongan) {
        const p = polos(b[3]);
        expect(p >= sebelum, `${b[1]} ${p} < ${sebelum}`).toBe(true);
        sebelum = p;
      }
    });
  });

  it('memuat setiap kata tepat sekali dan isinya sama dengan baris/', () => {
    const dariPy = py.flat().sort((a, b) => a[0] - b[0]);
    expect(dariPy.length).toBe(125264);
    expect(semua.length).toBe(125264);
    expect(JSON.stringify(dariPy)).toBe(JSON.stringify(semua));
  });

  it('id di baris/ berurutan, jadi letak kata bisa dihitung dari id', () => {
    baris.forEach((potongan, i) => potongan.forEach((b, j) => expect(b[0]).toBe(i * indeks.barisPerBerkas + j)));
  });

  it('awal.json menunjuk potongan py tempat tiap kata berawalan aksara itu berada (simp dan trad)', () => {
    const awal = baca<Record<string, number[]>>('awal.json');
    const kurang: string[] = [];
    py.forEach((potongan, i) => {
      for (const b of potongan) for (const k of [b[1], b[2]]) if (k && !awal[[...k][0]!]?.includes(i)) kurang.push(k);
    });
    expect(kurang).toEqual([]);
  });

  it('id.json memuat semua kata yang punya arti Indonesia', () => {
    expect(baca<BarisKata[]>('id.json')).toEqual(semua.filter((b) => b[5] !== ''));
  });
});

describe('indeks Inggris (en/) dan kata yang memuat aksara (isi/)', () => {
  const en = indeks.en.map((_, i) => baca<[string, number[]][]>(`en/${nomor(i)}.json`));
  const isi = indeks.isi.map((_, i) => baca<Record<string, number[]>>(`isi/${nomor(i)}.json`));

  it('kata Inggris terurut lintas potongan dan menunjuk ke kata yang artinya memang memuatnya di awal kata', () => {
    const kunci = en.flatMap((p) => p.map(([t]) => t));
    expect([...kunci].sort()).toEqual(kunci);
    en.forEach((p, i) => expect(p[0]![0]).toBe(indeks.en[i]));
    for (const t of ['eat', 'student', 'water', 'hello', 'to']) {
      const i = indeks.en.filter((a) => a <= t).length - 1;
      const ids = new Map(en[i]).get(t)!;
      expect(ids.length, t).toBeGreaterThan(0);
      expect(ids.length, t).toBeLessThanOrEqual(60);
      for (const id of ids) expect(` ${semua[id]![4].toLowerCase().replace(/[/;(),.:!?"]/g, ' ')} `, `${t} ${semua[id]![1]}`).toContain(` ${t} `);
    }
  });

  it('arti yang persis (atau "to ...") didahulukan', () => {
    const i = indeks.en.filter((a) => a <= 'eat').length - 1;
    const pertama = semua[new Map(en[i]).get('eat')![0]!]!;
    expect(pertama[4].toLowerCase().split(/\/|; /).some((d) => d === 'eat' || d === 'to eat')).toBe(true);
  });

  it('daftar kata per aksara: lengkap, terpendek dulu lalu yang umum', () => {
    isi.forEach((p, i) => {
      expect(Object.keys(p)[0]).toBe(indeks.isi[i]);
      for (const [ch, ids] of Object.entries(p)) {
        let sebelum = [0, -1];
        for (const id of ids) {
          const simp = semua[id]![1];
          const urut = [[...simp].length, id];
          if (!simp.includes(ch) || simp === ch) throw new Error(`${ch}: ${simp}`);
          if (urut[0]! < sebelum[0]! || (urut[0] === sebelum[0] && id <= sebelum[1]!)) throw new Error(`urutan ${ch}: ${simp}`);
          sebelum = urut;
        }
      }
    });
    const harap = semua.filter((b) => b[1].includes('学') && b[1] !== '学').length;
    expect(isi.map((p) => p['学']).find(Boolean)).toHaveLength(harap);
  });
});

describe('huruf dan kalimat', () => {
  const huruf = indeks.huruf.map((_, i) => baca<Record<string, BarisHuruf>>(`huruf/${nomor(i)}.json`));

  it('semua aksara ada, terurut menurut kode, dengan goresan dan median sejumlah goresannya', () => {
    const kunci = huruf.flatMap((p) => Object.keys(p));
    expect(kunci.length).toBe(9574);
    for (let i = 1; i < kunci.length; i++) expect(kunci[i]!.codePointAt(0)!).toBeGreaterThan(kunci[i - 1]!.codePointAt(0)!);
    huruf.forEach((p, i) => expect(Object.keys(p)[0]).toBe(indeks.huruf[i]));
    for (const p of huruf) for (const [ch, h] of Object.entries(p)) {
      if (h[9].length !== h[8] || h[10].split(';').length !== h[8]) throw new Error(`goresan ${ch} tidak cocok`);
    }
    expect(baca<DaftarHuruf>('daftar-huruf.json').huruf).toBe(kunci.join(''));
  });

  it('kalimat satu berkas, lengkap', () => {
    const k = baca<BarisKalimat[]>('kalimat.json');
    expect(k.length).toBe(2165);
    expect(k.find((b) => b[1] === '谢谢')).toEqual([1, '谢谢', 'xièxie', expect.stringContaining('terima kasih')]);
  });
});

describe('daftar aman Mode Anak', () => {
  const anak = baca<never>('../kamus_anak.json') as unknown as {
    words: Record<string, { simp: string; en: string | null }>;
    chars: Record<string, { def?: string | null; ehint?: string | null } | null>;
  };

  it('setiap kata di daftar ditandai (disembunyikan atau artinya diganti) dan hanya kata itu', () => {
    const tanda = semua.filter((b) => b.length > 8).map((b) => `${b[1]}|${b[8]}`).sort();
    const harap = Object.values(anak.words).map((w) => `${w.simp}|${w.en ?? 0}`).sort();
    expect(tanda).toEqual(harap);
  });

  it('setiap aksara di daftar ditandai sama persis', () => {
    const tanda: Record<string, unknown> = {};
    indeks.huruf.forEach((_, i) => {
      for (const [ch, h] of Object.entries(baca<Record<string, BarisHuruf>>(`huruf/${nomor(i)}.json`))) if (h.length > 11) tanda[ch] = h[11];
    });
    const harap: Record<string, unknown> = {};
    const tersembunyi: string[] = [];
    for (const [ch, c] of Object.entries(anak.chars)) {
      if (c === null) { harap[ch] = 0; tersembunyi.push(ch); continue; }
      harap[ch] = { ...('def' in c ? { d: c.def ?? '' } : {}), ...('ehint' in c ? { e: c.ehint ?? '' } : {}) };
    }
    expect(tanda).toEqual(harap);
    expect([...baca<DaftarHuruf>('daftar-huruf.json').anakTersembunyi].sort()).toEqual(tersembunyi.sort());
  });
});
