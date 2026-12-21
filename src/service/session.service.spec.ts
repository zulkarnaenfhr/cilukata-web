// Tes sesi untuk bagian pengenalan ucapan dan pinyin: kapan soal bicara mati, penilai, dan pinyin nama Mandarin.
import { beforeEach, describe, expect, it } from 'vitest';
import { clearPinyinCache } from '@resolver/pinyin.resolver';
import { PengenalPalsu, sesiUji } from '@base/helper/testing/sesi.testing';
import { PENGENAL_KOSONG } from '@base/entity/speech-port.model';
import { MemoryStorage } from '@base/security/storage.service';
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

describe('Session: soal dengar dan bicara dimatikan pelajar', () => {
  it('berlaku 1 jam lalu menyala lagi sendiri', () => {
    let jam = 1_000_000;
    const sesi = sesiUji({ now: () => jam });
    expect(sesi.userListeningOff).toBe(false);
    expect(sesi.listeningOffEnds).toBeNull();
    sesi.userListeningOff = true;
    expect(sesi.userListeningOff).toBe(true);
    expect(sesi.listeningOffEnds).toBe(1_000_000 + 3_600_000);
    jam += 3_599_999;
    expect(sesi.userListeningOff).toBe(true);
    jam += 1;
    expect(sesi.userListeningOff).toBe(false);
    expect(sesi.listeningOffEnds).toBeNull();
  });

  it('dengar dan bicara berdiri sendiri; bisa dinyalakan lagi lebih awal; ganti bahasa menyalakan keduanya', () => {
    const sesi = sesiUji({ now: () => 5 });
    sesi.userSpeakingOff = true;
    expect(sesi.userListeningOff).toBe(false);
    expect(sesi.speakingOffEnds).toBe(5 + 3_600_000);
    sesi.userSpeakingOff = false;
    expect(sesi.userSpeakingOff).toBe(false);
    sesi.userListeningOff = true;
    sesi.userSpeakingOff = true;
    sesi.setLanguage('english');
    expect(sesi.userListeningOff).toBe(false);
    expect(sesi.userSpeakingOff).toBe(false);
  });
});

describe('Session: pengaturan tampilan dan suara', () => {
  it('pinyin dan efek suara tersimpan bersama kemajuan dan terbaca lagi di sesi berikutnya', () => {
    const simpan = new MemoryStorage();
    const a = sesiUji({ storage: simpan });
    expect(a.showPinyin).toBe(true);
    expect(a.soundEffectsOn).toBe(true);
    a.showPinyin = false;
    a.soundEffectsOn = false;
    const b = sesiUji({ storage: simpan });
    expect(b.showPinyin).toBe(false);
    expect(b.soundEffectsOn).toBe(false);
  });

  it('atur ulang kemajuan tidak mengubah pengaturan tampilan dan suara', () => {
    const sesi = sesiUji();
    sesi.showPinyin = false;
    sesi.progress.addXP(20);
    sesi.progress.resetAll();
    expect(sesi.progress.xp).toBe(0);
    expect(sesi.showPinyin).toBe(false);
  });
});

describe('Session: penyimpanan dijaga browser', () => {
  it('meminta persist() dan membaca persisted() dari navigator.storage tiruan', async () => {
    const panggilan: string[] = [];
    const sesi = sesiUji({ penyimpananBrowser: { persist: async () => { panggilan.push('persist'); return true; }, persisted: async () => false } });
    expect(await sesi.isPersisted()).toBe(false);
    expect(await sesi.requestPersistence()).toBe(true);
    expect(panggilan).toEqual(['persist']);
  });

  it('tanpa dukungan browser: false, tanpa galat', async () => {
    const sesi = sesiUji({ penyimpananBrowser: {} });
    expect(await sesi.requestPersistence()).toBe(false);
    expect(await sesi.isPersisted()).toBe(false);
  });
});

describe('Session: atur ulang data belajar', () => {
  it('menghapus kemajuan, buku kesalahan, kartu, catatan menulis, dan salinan data rusak; pengaturan tetap', () => {
    const storage = new MemoryStorage();
    storage.setItem('cilukata.progress.v1', 'rusak');
    storage.setItem('cilukata.library.v1', 'rusak');
    const sesi = new Session({ storage });
    sesi.progress.setUserName('Sari');
    sesi.progress.finish({ id: 'b1-1' }, 10);
    sesi.progress.noteAnswer('zh:x', false);
    sesi.library.toggleSave({ word: '人', py: 'rén', meaning: 'orang', asal: 'kamus' });
    sesi.library.recordWriting('人', 'ingatan', 0);
    sesi.userListeningOff = true;
    sesi.resetBelajar();
    expect(sesi.progress.xp).toBe(0);
    expect(sesi.progress.mistakes).toEqual({});
    expect(sesi.progress.userName).toBe('Sari');
    expect(sesi.library.snapshot()).toEqual({ writing: {}, cards: {} });
    expect(sesi.userListeningOff).toBe(false);
    for (const k of ['progress', 'library']) expect(storage.getItem(`cilukata.${k}.v1.rusak`)).toBeNull();
  });
});
