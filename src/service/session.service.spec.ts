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

describe('Session: dua tab memakai penyimpanan yang sama', () => {
  /** Dua sesi di atas satu penyimpanan, seperti dua tab browser. */
  const duaTab = () => {
    const storage = new MemoryStorage();
    return { a: sesiUji({ storage }), b: sesiUji({ storage }), storage };
  };
  const kata = (word: string) => ({ word, py: word, meaning: 'arti', asal: 'kamus' as const });

  it('tab lama mengganti pengaturan tanpa peristiwa storage: pelajaran dan XP dari tab lain tetap ada', () => {
    const { a, b, storage } = duaTab();
    a.progress.finish({ id: 'b1-1' }, 15);
    b.progress.setSoundEffects(false);
    const baru = sesiUji({ storage });
    expect([baru.progress.xp, baru.progress.timesCompleted({ id: 'b1-1' }), baru.progress.soundEffects]).toEqual([15, 1, false]);
  });

  it('dua tab sama-sama belajar: XP, hitungan selesai, buku kesalahan, dan ulangan dijumlahkan', () => {
    const { a, b, storage } = duaTab();
    a.progress.finish({ id: 'b1-1' }, 10);
    b.progress.finish({ id: 'b1-1' }, 10);
    a.progress.addXP(5);
    b.progress.noteAnswer('zh:x', false);
    a.progress.noteAnswer('zh:y', false);
    b.progress.reviewVocab('人|rén', 'ingat');
    a.progress.finishCall('b1');
    const baru = sesiUji({ storage });
    expect([baru.progress.xp, baru.progress.timesCompleted({ id: 'b1-1' })]).toEqual([25, 2]);
    expect(Object.keys(baru.progress.mistakes).sort()).toEqual(['zh:x', 'zh:y']);
    expect(Object.keys(baru.progress.vocab)).toEqual(['人|rén']);
    expect(baru.progress.callDone('b1')).toBe(true);
  });

  it('kartu hafalan dan catatan menulis dari dua tab tidak saling menimpa', () => {
    const { a, b, storage } = duaTab();
    a.library.toggleSave(kata('人'));
    b.library.toggleSave(kata('大'));
    a.library.recordWriting('人', 'ingatan', 0);
    b.library.recordWriting('大', 'jiplak', 1);
    const baru = sesiUji({ storage });
    expect(baru.library.semuaKartu().map((k) => k.word).sort()).toEqual(['大', '人'].sort());
    expect(Object.keys(baru.library.snapshot().writing).sort()).toEqual(['大', '人'].sort());
  });

  it('"Atur ulang" di satu tab berlaku juga di tab lain, walau tab lain menyimpan sesudahnya', () => {
    const { a, b, storage } = duaTab();
    a.progress.finish({ id: 'b1-1' }, 10);
    a.library.toggleSave(kata('人'));
    b.segarkan();
    a.resetBelajar();
    b.progress.setSoundEffects(false);
    b.library.toggleSave(kata('大'));
    const baru = sesiUji({ storage });
    expect(baru.progress.xp).toBe(0);
    expect(baru.library.semuaKartu().map((k) => k.word)).toEqual(['大']);
  });

  it('impor cadangan di satu tab berlaku juga di tab lain', () => {
    const { a, b, storage } = duaTab();
    b.progress.addXP(5);
    a.progress.replaceAll({ ...a.progress.snapshot(), xp: 900 });
    b.progress.addXP(1);
    expect(sesiUji({ storage }).progress.xp).toBe(901);
  });

  it('segarkan(): data dan mode dari tab lain dibaca, dan pendengar diberi tahu hanya bila berubah', () => {
    const { a, b } = duaTab();
    let kabar = 0;
    b.progress.subscribe(() => kabar++);
    b.library.subscribe(() => kabar++);
    b.modes.subscribe(() => kabar++);
    b.segarkan();
    expect(kabar).toBe(0);
    a.progress.addXP(7);
    a.library.toggleSave(kata('人'));
    a.modes.chooseAdult();
    b.segarkan();
    expect([b.progress.xp, b.library.semuaKartu().length, b.modes.mode, kabar]).toEqual([7, 1, 'dewasa', 3]);
  });

  it('gagal menulis (ruang penuh): isi di memori tidak dibuang oleh penyegaran', () => {
    const storage = new MemoryStorage();
    const sesi = sesiUji({ storage });
    sesi.progress.addXP(5);
    storage.setItem = () => { throw new Error('penuh'); };
    sesi.progress.addXP(5);
    sesi.progress.addXP(5);
    expect(sesi.progress.xp).toBe(15);
    expect(sesi.progress.saveOk).toBe(false);
  });
});
