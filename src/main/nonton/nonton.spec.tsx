// Tes Nonton: daftar, satu episode sampai hasil (ketiga bahasa), isian, dan data episode.
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { bukaAlamat, ketuk, klik, tutupSemua } from '@base/helper/testing/main-soal.testing';
import { sesiUji, tunggu } from '@base/helper/testing/sesi.testing';
import { act, fireEvent } from '@testing-library/react';
import { bintang, bukti, muatEpisode, pemeran, periksaKetik, RAUT } from './nonton.data';

afterEach(tutupSemua);
beforeEach(() => localStorage.clear());

describe('Nonton: data', () => {
  it.each(['english', 'mandarin', 'japanese'] as const)('%s: 8 episode yang soalnya bisa dijawab', async (bahasa) => {
    const daftar = await muatEpisode(bahasa);
    expect(daftar).toHaveLength(8);
    for (const e of daftar) {
      expect(pemeran(e).length).toBeGreaterThan(1);
      for (const b of e.baris) expect(RAUT).toContain(b.raut);
      for (const s of e.soal) {
        const [a, z] = bukti(s);
        expect(a).toBeGreaterThanOrEqual(0);
        expect(z).toBeLessThan(e.baris.length);
        if (s.baris !== undefined) expect(e.baris[s.baris]!.teks).toContain(s.kata);
        else expect(s.salah).not.toContain(s.benar);
        if (bahasa !== 'english' && s.baris !== undefined) expect(s.kecoh).toHaveLength(3);
      }
    }
  });

  it('ketikan isian dan bintang', () => {
    expect(periksaKetik(' Announcement. ', 'announcement')).toBe('tepat');
    expect(periksaKetik('anouncement', 'announcement')).toBe('ejaan');
    expect(periksaKetik('cot', 'cat')).toBe('salah');
    expect([bintang(6, 6), bintang(4, 6), bintang(2, 6), bintang(0, 6)]).toEqual([3, 2, 1, 0]);
  });
});

describe('Nonton: halaman', () => {
  it('tautan di Video Call membuka daftar, lalu episode', async () => {
    const { akar } = await bukaAlamat(sesiUji(), '/panggilan');
    expect(akar.querySelector('.hub__nonton')?.getAttribute('href')).toBe('#/nonton');
  });

  it.each(['mandarin', 'english', 'japanese'] as const)('%s: tonton sampai habis, jawab semua benar, dapat XP dan bintang', async (bahasa) => {
    const sesi = sesiUji();
    sesi.progress.setLanguage(bahasa);
    const e = (await muatEpisode(bahasa))[0]!;
    const { akar } = await bukaAlamat(sesi, '/nonton/1');
    await tunggu(20);
    klik(akar, 'Mulai menonton');
    for (let i = 0; i < e.baris.length; i++) {
      act(() => sesi.suara.selesaiBicara());
      await tunggu(420);
    }
    klik(akar, 'Jawab soalnya');
    const xp = sesi.progress.xp;
    for (const [n, s] of e.soal.entries()) {
      const input = akar.querySelector<HTMLInputElement>('.nonton__ketik');
      if (input) fireEvent.change(input, { target: { value: s.kata } });
      else {
        const benar = (s.benar ?? s.kata!).replace(/\[[^\]]*\]/g, '');
        ketuk([...akar.querySelectorAll('.nonton__opsi')].find((o) => {
          const salin = o.cloneNode(true) as HTMLElement;
          salin.querySelectorAll('rt').forEach((r) => r.remove());
          return salin.textContent === benar;
        }));
      }
      klik(akar, 'Periksa');
      klik(akar, n + 1 < e.soal.length ? 'Lanjut' : 'Lihat hasil');
    }
    expect(akar.textContent).toContain('Semua ketahuan!');
    expect(sesi.progress.xp - xp).toBe(5 + e.soal.length * 5 + 10);
    expect(localStorage.getItem('cilukata.nonton.v1')).toContain('-1":3');
  }, 20000);

  it('jawaban salah dicoret dan boleh dicoba lagi', async () => {
    const sesi = sesiUji();
    const e = (await muatEpisode('mandarin'))[0]!;
    const { akar } = await bukaAlamat(sesi, '/nonton/1');
    await tunggu(20);
    klik(akar, 'Mulai menonton');
    for (let i = 0; i < e.baris.length; i++) { act(() => sesi.suara.selesaiBicara()); await tunggu(420); }
    klik(akar, 'Jawab soalnya');
    ketuk([...akar.querySelectorAll('.nonton__opsi')].find((o) => o.textContent === e.soal[0]!.salah![0]));
    klik(akar, 'Periksa');
    expect(akar.textContent).toContain('Hampir.');
    expect(akar.querySelector('.nonton__opsi.coret')?.textContent).toBe(e.soal[0]!.salah![0]);
  }, 20000);
});
