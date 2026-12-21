// Tes sesi untuk bagian pengenalan ucapan dan pinyin: kapan soal bicara mati, penilai, dan pinyin nama Mandarin.
import { beforeEach, describe, expect, it } from 'vitest';
import { clearPinyinCache } from '@resolver/pinyin.resolver';
import { PengenalPalsu, sesiUji } from '@base/helper/testing/sesi.testing';
import { PENGENAL_KOSONG } from '@base/entity/speech-port.model';
import { Session } from './session.service';

describe('Session: soal bicara', () => {
  it('tanpa pengenalan ucapan soal bicara mati walau Dewasa', () => {
    const sesi = sesiUji();
    sesi.modes.chooseAdult();
    expect(sesi.recognizer).toBe(PENGENAL_KOSONG);
    expect(sesi.speakingOff).toBe(true);
  });

  it('Dewasa dengan pengenalan: menyala; Anak dan belum dipilih: tetap mati', () => {
    const sesi = sesiUji({ recognizer: new PengenalPalsu() });
    expect(sesi.speakingOff).toBe(true); // belum dipilih dihitung Anak
    sesi.modes.chooseKids();
    expect(sesi.speakingOff).toBe(true);
    sesi.modes.chooseAdult();
    expect(sesi.speakingOff).toBe(false);
    sesi.userSpeakingOff = true;
    expect(sesi.speakingOff).toBe(true);
  });

  it('izin ditolak mematikan soal bicara di Dewasa', () => {
    const pengenal = new PengenalPalsu();
    const sesi = sesiUji({ recognizer: pengenal });
    sesi.modes.chooseAdult();
    pengenal.available = false;
    expect(sesi.speakingOff).toBe(true);
  });
});

describe('Session: pinyin dan penilai', () => {
  // Tabel yang sudah dimuat disimpan di pemuat; tiap tes mulai dari kosong.
  beforeEach(() => clearPinyinCache());

  it('penilai bekerja setelah tabel dimuat; sebelumnya hanya mencocokkan aksara apa adanya', async () => {
    const sesi = sesiUji();
    expect(sesi.judge(['再'], '在')).toBe(false);
    expect(await sesi.loadPinyin()).toBe(true);
    expect(sesi.judge(['再'], '在')).toBe(true);
    expect(await sesi.loadPinyin()).toBe(true);
  });

  it('gagal memuat tabel tidak melempar galat', async () => {
    const sesi = new Session({ fetcher: () => Promise.reject(new Error('putus')) });
    expect(await sesi.loadPinyin()).toBe(false);
    expect(sesi.pinyinTable.ukuran).toBe(0);
  });

  it('nama Mandarin pelajar ditulis dengan pinyin ber-nada di materi', async () => {
    const sesi = sesiUji();
    sesi.progress.setUserName('Ming');
    sesi.progress.setChineseName('李明');
    const kursus = await sesi.course();
    const teks = JSON.stringify(kursus);
    expect(teks).toContain('Lǐmíng');
    expect(teks).not.toContain('Āndí');
  });
});
