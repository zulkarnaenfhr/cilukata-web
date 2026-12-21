// Pembantu tes: pengambil potongan kamus dari public/data/kamus tanpa jaringan.
import fs from 'node:fs';
import path from 'node:path';

/** Isi satu berkas kamus menurut alamatnya (mis. "./data/kamus/py/001.json?v=abc"). Berkas yang tidak ada menolak. */
export function kamusNyata(url: string): Promise<unknown> {
  const nama = url.split('?')[0]!.split('kamus/')[1]!;
  return Promise.resolve().then(() => JSON.parse(fs.readFileSync(path.join(process.cwd(), 'public', 'data', 'kamus', nama), 'utf8')) as unknown);
}
