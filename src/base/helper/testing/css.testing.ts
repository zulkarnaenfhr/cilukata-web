// Pembantu tes: menggabungkan semua berkas CSS proyek (global, komponen, halaman) menjadi satu teks
// supaya tes tata letak dapat memeriksa aturan di mana pun letaknya.
import fs from 'node:fs';
import path from 'node:path';

/** Mencari berkas `.css` di bawah sebuah folder. */
function cariCss(folder: string): string[] {
  return fs.readdirSync(folder, { withFileTypes: true }).flatMap((e) => {
    const p = path.join(folder, e.name);
    return e.isDirectory() ? cariCss(p) : e.name.endsWith('.css') ? [p] : [];
  });
}

/** Seluruh CSS di `src/` sebagai satu teks. */
export function cssSemua(): string {
  return cariCss(path.join(process.cwd(), 'src')).sort().map((p) => fs.readFileSync(p, 'utf8')).join('\n');
}

/** Isi semua blok `@media <syarat> { ... }` (syarat harus persis, mis. `(max-height: 500px)`), digabung. */
export function cssMedia(css: string, syarat: string): string {
  const kepala = `@media ${syarat} {`;
  const isi: string[] = [];
  for (let awal = css.indexOf(kepala); awal >= 0; awal = css.indexOf(kepala, awal + 1)) {
    let dalam = 1;
    let i = awal + kepala.length;
    for (; i < css.length && dalam > 0; i++) dalam += css[i] === '{' ? 1 : css[i] === '}' ? -1 : 0;
    isi.push(css.slice(awal + kepala.length, i - 1));
  }
  return isi.join('\n');
}
