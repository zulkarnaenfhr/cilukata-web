// Latihan nada Mandarin: dengar satu suku kata, pilih nadanya.
import { act } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { bukaAlamat, ketuk, klik, tombolBerteks, tutupSemua } from '@base/helper/testing/main-soal.testing';
import { sesiUji } from '@base/helper/testing/sesi.testing';
import { tabelPinyinNyata } from '@base/helper/testing/materi.testing';
import { SOAL_NADA } from './soal-nada.constant';

afterEach(tutupSemua);

const diputar = (sesi: ReturnType<typeof sesiUji>): string => sesi.suara.catatan.filter((c) => c.startsWith('speak:')).at(-1)!.slice(6);

describe('latihan nada', () => {
  it('tiap aksara soal cocok dengan pinyin dan nada di tabel aplikasi, dan tiap nada punya cukup soal', () => {
    const tabel = tabelPinyinNyata();
    for (const s of SOAL_NADA) {
      expect(tabel.nada(s.hz), s.hz).toBe(s.py);
    }
    for (const n of [1, 2, 3, 4]) expect(SOAL_NADA.filter((s) => s.nada === n).length).toBeGreaterThanOrEqual(8);
  });

  it('dibuka dari peta Mandarin saja', async () => {
    const sesi = sesiUji();
    expect((await bukaAlamat(sesi, '/peta')).akar.querySelector('a[href="#/nada"]')).toBeTruthy();
    sesi.setLanguage('english');
    expect((await bukaAlamat(sesi, '/peta')).akar.querySelector('a[href="#/nada"]')).toBeNull();
  });

  it('sepuluh soal dengan suara perangkat; jawaban benar dihitung dan menjadi XP', async () => {
    const sesi = sesiUji();
    const { akar } = await bukaAlamat(sesi, '/nada');
    klik(akar, 'Mulai');
    for (let i = 0; i < 10; i++) {
      const soal = SOAL_NADA.find((s) => s.hz === diputar(sesi))!;
      expect(sesi.suara.perangkat).toBe(true);
      expect(akar.textContent).not.toContain(soal.hz);
      const pilihan = [...akar.querySelectorAll<HTMLButtonElement>('.nada__pilihan button')];
      // Soal pertama sengaja salah.
      ketuk(pilihan[i === 0 ? soal.nada % 4 : soal.nada - 1]);
      expect(akar.querySelector('.nada__jawaban')!.textContent).toContain(soal.hz);
      await act(async () => { klik(akar, 'Lanjut'); });
    }
    expect(akar.textContent).toContain('Benar 9 dari 10.');
    expect(sesi.progress.xp).toBe(9);
    expect(tombolBerteks(akar, 'Ulangi')).toBeTruthy();
  });
});
