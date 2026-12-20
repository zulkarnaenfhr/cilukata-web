// Tes arsitektur atomic design: arah impor antar tingkat komponen dijaga oleh tes ini, bukan oleh kebiasaan.
//   atoms      -> tidak mengimpor komponen lain
//   molecules  -> hanya atoms
//   organisms  -> atoms dan molecules
//   templates  -> atoms, molecules, dan organisms
//   halaman    -> semuanya (di folder src/main)
// Komponen tidak boleh mengimpor dari src/main, dan hooks/service tidak boleh mengimpor komponen atau halaman.
import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

const SRC = path.join(process.cwd(), 'src');
const TINGKAT = ['atoms', 'molecules', 'organisms', 'templates'] as const;
type Tingkat = (typeof TINGKAT)[number];

/** Tingkat mana saja yang boleh diimpor oleh tiap tingkat. */
const BOLEH: Record<Tingkat, readonly Tingkat[]> = {
  atoms: [],
  molecules: ['atoms'],
  organisms: ['atoms', 'molecules'],
  templates: ['atoms', 'molecules', 'organisms'],
};

/** Semua berkas `.ts` dan `.tsx` di bawah sebuah folder. */
function berkas(folder: string): string[] {
  if (!fs.existsSync(folder)) return [];
  return fs.readdirSync(folder, { withFileTypes: true }).flatMap((e) => {
    const p = path.join(folder, e.name);
    return e.isDirectory() ? berkas(p) : /\.tsx?$/.test(e.name) ? [p] : [];
  });
}

/** Daftar tujuan `import ... from '...'` (dan `import '...'`) dalam sebuah berkas. */
function impor(file: string): string[] {
  const teks = fs.readFileSync(file, 'utf8');
  return [...teks.matchAll(/^\s*(?:import|export)\s[^;]*?from\s+['"]([^'"]+)['"]|^\s*import\s+['"]([^'"]+)['"]/gm)].map((m) => (m[1] ?? m[2])!);
}

/** Mengubah tujuan impor menjadi jalur mutlak di bawah `src` (null bila paket luar). */
function jalur(dari: string, tujuan: string): string | null {
  if (tujuan.startsWith('.')) return path.resolve(path.dirname(dari), tujuan);
  const alias: Record<string, string> = { '@app': 'app', '@base': 'base', '@service': 'service', '@resolver': 'resolver', '@main': 'main', '@assets': 'assets', '@tests': '../tests' };
  const awal = tujuan.split('/')[0]!;
  return alias[awal] ? path.join(SRC, alias[awal]!, tujuan.slice(awal.length + 1)) : null;
}

/** Tingkat komponen dari sebuah jalur (null bila bukan di dalam `base/components/<tingkat>`). */
function tingkatDari(p: string): Tingkat | null {
  const rel = path.relative(path.join(SRC, 'base/components'), p).split(path.sep);
  return (TINGKAT as readonly string[]).includes(rel[0]!) ? (rel[0] as Tingkat) : null;
}

describe('arah impor komponen (atomic design)', () => {
  // `index.ts` di tingkat hanya mengekspor ulang komponennya, jadi tidak ikut diperiksa (isinya dijaga tes folder di atas).
  const semuaKomponen = TINGKAT.flatMap((t) => berkas(path.join(SRC, 'base/components', t))).filter((f) => path.dirname(path.dirname(f)) !== path.join(SRC, 'base/components') || path.basename(f) !== 'index.ts');

  it('setiap tingkat berisi komponen, dan tiap komponen punya folder, tsx, spec, dan index (css hanya bila komponennya bergaya)', () => {
    for (const t of TINGKAT) {
      const folder = path.join(SRC, 'base/components', t);
      expect(fs.existsSync(path.join(folder, 'index.ts')), `${t}/index.ts`).toBe(true);
      const anak = fs.readdirSync(folder, { withFileTypes: true }).filter((e) => e.isDirectory()).map((e) => e.name);
      expect(anak.length, t).toBeGreaterThan(0);
      for (const nama of anak) {
        for (const akhiran of ['component.tsx', 'component.spec.tsx']) {
          expect(fs.existsSync(path.join(folder, nama, `${nama}.${akhiran}`)), `${t}/${nama}/${nama}.${akhiran}`).toBe(true);
        }
        expect(fs.existsSync(path.join(folder, nama, 'index.ts')), `${t}/${nama}/index.ts`).toBe(true);
        // Bila komponen memanggil berkas css, berkasnya harus bernama sama dengan komponen.
        const isi = fs.readFileSync(path.join(folder, nama, `${nama}.component.tsx`), 'utf8');
        if (/import\s+'\.\/[^']*\.css'/.test(isi)) expect(isi, `${t}/${nama}`).toContain(`'./${nama}.component.css'`);
      }
    }
  });

  it('komponen hanya mengimpor tingkat yang lebih rendah (tanpa impor terbalik) dan tidak mengimpor halaman', () => {
    const pelanggaran: string[] = [];
    for (const f of semuaKomponen) {
      const saya = tingkatDari(f)!;
      for (const tujuan of impor(f)) {
        const p = jalur(f, tujuan);
        if (!p) continue;
        const rel = path.relative(SRC, f);
        if (p.startsWith(path.join(SRC, 'main')) || p.startsWith(path.join(SRC, 'app'))) pelanggaran.push(`${rel} mengimpor halaman/aplikasi: ${tujuan}`);
        if (p.startsWith(path.join(SRC, 'resolver'))) pelanggaran.push(`${rel} mengimpor resolver: ${tujuan}`);
        const komponenIni = path.relative(path.join(SRC, 'base/components', saya), f).split(path.sep)[0];
        const tingkatTujuan = tingkatDari(p);
        if (tingkatTujuan === null) {
          // Impor lewat `@base/components` (index teratas) dilarang karena menyembunyikan arah.
          if (p === path.join(SRC, 'base/components') || p === path.join(SRC, 'base/components/index')) pelanggaran.push(`${rel} mengimpor index teratas komponen: ${tujuan}`);
          continue;
        }
        if (tingkatTujuan === saya) {
          // Dalam satu tingkat hanya boleh mengimpor dirinya sendiri (berkas di folder yang sama).
          const komponenTujuan = path.relative(path.join(SRC, 'base/components', tingkatTujuan), p).split(path.sep)[0];
          if (komponenTujuan !== komponenIni) pelanggaran.push(`${rel} (${saya}) mengimpor komponen sejajar: ${tujuan}`);
        } else if (!BOLEH[saya].includes(tingkatTujuan)) {
          pelanggaran.push(`${rel} (${saya}) mengimpor ${tingkatTujuan}: ${tujuan}`);
        }
      }
    }
    expect(pelanggaran).toEqual([]);
  });

  it('hooks, service, resolver, dan entity tidak mengimpor komponen atau halaman', () => {
    const pelanggaran: string[] = [];
    for (const dir of ['base/hooks', 'service', 'base/entity', 'base/security', 'base/helper']) {
      for (const f of berkas(path.join(SRC, dir)).filter((x) => !/\.spec\.tsx?$/.test(x) && !x.includes(`${path.sep}testing${path.sep}`))) {
        for (const tujuan of impor(f)) {
          const p = jalur(f, tujuan);
          if (!p) continue;
          if (p.startsWith(path.join(SRC, 'main')) || p.startsWith(path.join(SRC, 'base/components')) || p.startsWith(path.join(SRC, 'app'))) {
            pelanggaran.push(`${path.relative(SRC, f)} mengimpor ${tujuan}`);
          }
        }
      }
    }
    expect(pelanggaran).toEqual([]);
  });

  it('halaman tidak mengimpor berkas dalam komponen lewat jalur dalam (hanya lewat index tingkatnya)', () => {
    const pelanggaran: string[] = [];
    for (const f of berkas(path.join(SRC, 'main')).filter((x) => !/\.spec\.tsx?$/.test(x))) {
      for (const tujuan of impor(f)) {
        if (/^@base\/components\/(atoms|molecules|organisms|templates)\/.+/.test(tujuan)) pelanggaran.push(`${path.relative(SRC, f)} -> ${tujuan}`);
      }
    }
    expect(pelanggaran).toEqual([]);
  });
});
