// Tes kartu yang tampil per mode: di Mode Anak kata tersembunyi hilang dan artinya dari daftar aman; tersimpan tetap.
import { describe, expect, it } from 'vitest';
import { sesiUji } from '@base/helper/testing/sesi.testing';
import { resolveKartu } from './kartu.resolver';

describe('resolveKartu', () => {
  it('Dewasa: semua kartu apa adanya; Anak: kata kamus yang disembunyikan tidak tampil, materi harus ada di materi anak', async () => {
    const sesi = sesiUji();
    sesi.modes.chooseAdult();
    const hao = (await sesi.kamus.readings('好')).find((e) => e.py === 'hǎo')!;
    const dewasa = (await sesi.kamus.readings('包养'))[0]!;
    sesi.library.toggleSave({ word: hao.simp, py: hao.py, meaning: 'arti lama', asal: 'kamus' });
    sesi.library.toggleSave({ word: dewasa.simp, py: dewasa.py, meaning: 'x', asal: 'kamus' });
    sesi.library.toggleSave({ word: '你好', py: 'nǐ hǎo', meaning: 'halo', asal: 'materi' });
    sesi.library.toggleSave({ word: '啤酒', py: 'tidak ada di materi', meaning: 'bir', asal: 'materi' });
    expect(await resolveKartu(sesi)).toHaveLength(4);

    sesi.modes.chooseKids();
    const anak = await resolveKartu(sesi);
    expect(anak.map((k) => k.word).sort()).toEqual(['你好', '好'].sort());
    expect(anak.find((k) => k.word === '好')!.meaning).not.toBe('arti lama');
    expect(sesi.library.semuaKartu()).toHaveLength(4);
  });
});
