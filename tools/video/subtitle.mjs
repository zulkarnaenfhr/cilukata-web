// Subtitle menyala per kata, waktunya diperkirakan dari panjang suara narasi.
import { AWAL, LAJU } from './suara-anak.mjs';

/** Subtitle: kata dikelompokkan pendek-pendek; waktunya dibagi menurut panjang kata dan jeda tanda baca. */
export function subtitle(teks, data) {
  let a = 0, z = data.length - 1;
  while (a < z && Math.abs(data[a]) < 0.02) a += 1;
  while (z > a && Math.abs(data[z]) < 0.02) z -= 1;
  const kata = teks.split(/\s+/).map((isi) => ({ isi, bobot: isi.length + 2 + (/[.!?]$/.test(isi) ? 6 : /[,:]$/.test(isi) ? 3 : 0) }));
  const total = kata.reduce((j, w) => j + w.bobot, 0);
  let t = AWAL + a / LAJU;
  const baris = [[]];
  for (const w of kata) {
    const lama = ((z - a) / LAJU) * w.bobot / total;
    const ini = baris.at(-1);
    const sebelum = ini.at(-1)?.isi ?? '';
    if (ini.length && (/[.!?]$/.test(sebelum) || ini.length >= 4 || ini.map((x) => x.isi).join(' ').length + w.isi.length > 20)) baris.push([]);
    baris.at(-1).push({ isi: w.isi, a: t, z: t + lama });
    t += lama;
  }
  return baris.map((b) => ({ a: b[0].a, z: b.at(-1).z, kata: b }));
}
