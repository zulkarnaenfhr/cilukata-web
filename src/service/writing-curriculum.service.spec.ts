// Tes daftar aksara latihan per unit (padanan `WritingCurriculum` iOS).
import { describe, expect, it } from 'vitest';
import { kamusNyata } from '@base/helper/testing/kamus.testing';
import { materiNyata } from '@base/helper/testing/materi.testing';
import { PemuatKamus } from '@resolver/kamus.resolver';
import { HanziDB } from './hanzi-db.service';
import { daftarUnitTulis, bisaDilatih } from './writing-curriculum.service';

const berdata = new HanziDB(new PemuatKamus(kamusNyata), false).hurufBerdata();

describe('daftarUnitTulis', () => {
  it('aksara tiap unit urut kemunculan, tanpa pengulangan lintas unit, hanya yang punya goresan', async () => {
    const data = await berdata;
    const unit = daftarUnitTulis(materiNyata('mandarin'), data, false);
    expect(unit.length).toBeGreaterThan(50);
    const semua = unit.flatMap((u) => u.chars);
    expect(new Set(semua).size).toBe(semua.length);
    expect(semua.every((c) => data.has(c))).toBe(true);
    expect(unit[0]!.chars[0]).toBe('妈');
    expect(unit[0]!.title).toBeTruthy();
  });

  it('Mode Anak melewati aksara pemicu', async () => {
    const data = await berdata;
    const kursus = { title: 'x', sections: [{ id: 's', title: '', subtitle: '', units: [{ id: 'u', title: 'U', subtitle: 'S', color: '', lessons: [{ id: 'l', title: '', subtitle: '', icon: '', exercises: [{ type: 'info' as const, title: '酒好' }] }] }] }] };
    expect(daftarUnitTulis(kursus, data, false)[0]!.chars).toEqual(['酒', '好']);
    expect(daftarUnitTulis(kursus, data, true)[0]!.chars).toEqual(['好']);
  });

  it('dari teks bebas hanya Hanzi yang punya data goresan', async () => {
    expect(bisaDilatih('我a爱!', await berdata)).toEqual(['我', '爱']);
  });
});
