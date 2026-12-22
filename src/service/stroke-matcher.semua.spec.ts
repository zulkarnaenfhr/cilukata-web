// Matcher asli atas semua aksara Jepang dan semua Hanzi kurikulum: tiap goresan pada gilirannya harus lulus (persis
// maupun agak goyang), urutan salah dan arah terbalik ditolak. Angka terukurnya ikut dicetak.
import { describe, expect, it } from 'vitest';
import { aksaraJepang, hanziKurikulum, ukur, type Aksara } from '@base/helper/testing/goresan.testing';
import { goresanSesuai } from './stroke-matcher.service';

const KUMPULAN: [string, () => Aksara[] | Promise<Aksara[]>, number][] = [
  ['aksara Jepang', aksaraJepang, 1872],
  ['Hanzi kurikulum', hanziKurikulum, 1000],
];

describe.each(KUMPULAN)('matcher atas semua %s', (nama, ambil, paling) => {
  it('goresan benar lulus, urutan salah dan arah terbalik ditolak', { timeout: 120_000 }, async () => {
    const aksara = await ambil();
    expect(aksara.length).toBeGreaterThanOrEqual(paling);
    const { gagalPersis, ...angka } = ukur(aksara, goresanSesuai);
    process.stdout.write(`${nama} (${aksara.length}): ${JSON.stringify(angka)}\n`);
    expect(gagalPersis).toEqual([]);
    expect(angka.benarGoyang).toBeGreaterThanOrEqual(99);
    expect(angka.tolakUrutan).toBeGreaterThanOrEqual(99);
    // Yang tersisa: titik sangat pendek dan lingkaran ゜, yang memang bebas arah.
    expect(angka.tolakTerbalik).toBeGreaterThanOrEqual(99);
  });
});
