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
