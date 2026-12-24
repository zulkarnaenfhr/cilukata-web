// Tes menyeluruh fase 2 (T28): semua data belajar ikut cadangan dan pulih utuh di perangkat lain, "Atur ulang" menghapus
// semuanya, data fase 1 tetap terbaca, dan satu alur dari pelajaran sampai buku, ujian, kartu, dan ulangan kosakata.
import { screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { bukaAlamat, jawab, ketuk, klik, sesiKecil, tutupSemua } from '@base/helper/testing/main-soal.testing';
import { pesan } from '@base/helper/message/id.message';
import { tunggu } from '@base/helper/testing/sesi.testing';
import { MemoryStorage } from '@base/security/storage.service';
import type { Exercise } from '@base/entity/course.model';
import { buatCadangan, periksaCadangan, teksCadangan } from '@service/backup.service';
import { defaultProgress } from '@service/progress-store.service';
import { Session } from '@service/session.service';

afterEach(tutupSemua);

/** Mengisi semua jenis data belajar. */
function isiSemua(sesi: Session): void {
  const p = sesi.progress;
  p.finish({ id: 't-1' }, 15);
  p.noteAnswer('zh:k1', false);
  p.finishExam('u1', 90);
  p.markWarmupShown();
  p.dismissPlacement();
  p.reviewVocab('人|rén', 'ingat');
  p.setReminderOn(true);
  p.setReminderMinutes(450);
  sesi.library.toggleSave({ word: '大', py: 'dà', meaning: 'besar', asal: 'materi' });
  sesi.library.review('大|dà', 'ingat');
  sesi.library.recordWriting('大', 'ingatan', 0);
}

describe('data belajar fase 2', () => {
  it('cadangan memuat semuanya dan pulih sama persis di perangkat lain', () => {
    const asal = new Session();
    isiSemua(asal);
    const teks = teksCadangan(buatCadangan(asal.progress.snapshot(), new Date(), asal.library.snapshot()));
    const hasil = periksaCadangan(teks);
    expect(hasil.ok).toBe(true);
    if (!hasil.ok) return;
    const tujuan = new Session();
    tujuan.progress.replaceAll(hasil.cadangan.kemajuan);
    tujuan.library.replaceAll(hasil.cadangan.pustaka!);
    expect(tujuan.progress.snapshot()).toEqual(asal.progress.snapshot());
    expect(tujuan.library.snapshot()).toEqual(asal.library.snapshot());
    expect(Object.keys(asal.library.snapshot().cards)).toEqual(['大|dà']);
  });

  it('"Atur ulang kemajuan" dari Profil menghapus semuanya; pengaturan (termasuk pengingat) tetap', async () => {
    const sesi = sesiKecil([{ type: 'choice', question: 'x', options: ['a', 'b'], key: 'zh:k1' }]);
    isiSemua(sesi);
    const { akar } = await bukaAlamat(sesi, '/profil');
    ketuk(screen.getByRole('button', { name: 'Atur ulang kemajuan' }));
    const tanya = screen.getByRole('alertdialog');
    expect(tanya.textContent).toContain('kartu hafalan');
    klik(tanya, pesan('profil.reset.ya'));
    await tunggu();
    expect(akar.textContent).toContain(pesan('profil.reset.selesai'));
    expect(sesi.progress.snapshot()).toEqual({ ...defaultProgress(), reminderOn: true, reminderMinutes: 450 });
    expect(sesi.library.snapshot()).toEqual({ writing: {}, cards: {} });
  });

  it('data simpanan fase 1 (tanpa kolom baru) terbaca utuh', () => {
    const storage = new MemoryStorage();
    storage.setItem('cilukata.progress.v1', JSON.stringify({ v: 1, data: { completed: { 'b1-u1-l1': 1 }, xp: 15, userName: 'Sari', dailyGoal: 50 } }));
    storage.setItem('cilukata.library.v1', JSON.stringify({ v: 1, data: { writing: {} } }));
    const sesi = new Session({ storage });
    expect([sesi.progress.loadStatus, sesi.progress.xp, sesi.progress.userName, sesi.progress.dailyGoal]).toEqual(['ok', 15, 'Sari', 50]);
    expect(sesi.progress.snapshot()).toMatchObject({ examBest: {}, vocab: {}, placementDismissed: false, reminderOn: false, warmupDay: null });
    expect(sesi.library.semuaKartu()).toEqual([]);
  });

  it('satu alur: pelajaran, buku kesalahan, kartu dari materi, ujian, dan ulangan kosakata', async () => {
    const materi: Exercise = { type: 'info', prompt: 'Kata baru', examples: [{ hz: '人', py: 'rén', id: 'orang' }] };
    const pilihan: Exercise = { type: 'choice', prompt: 'Pilih', question: 'tanya', options: ['betul', 'keliru'], key: 'zh:alur' };
    const sesi = sesiKecil([materi, pilihan]);
    // Pelajaran pertama: simpan kata dari kartu materi, lalu salah sekali.
    const satu = await bukaAlamat(sesi, '/pelajaran/t-1');
    ketuk(screen.getByRole('button', { name: 'Simpan 人 ke kartu hafalan' }));
    klik(satu.akar, 'Lanjut');
    jawab(satu.akar, pilihan, false);
    jawab(satu.akar, pilihan, true);
    expect(satu.akar.querySelector('.hasil')).not.toBeNull();
    // Pelajaran kedua didahului pemanasan dari buku kesalahan.
    const dua = await bukaAlamat(sesi, '/pelajaran/t-2');
    expect(dua.akar.querySelector('.pel__judul')?.textContent).toBe('Pemanasan');
    jawab(dua.akar, pilihan, false);
    klik(dua.akar, 'Lanjut');
    expect(dua.akar.querySelector('.hasil')).not.toBeNull();
    expect(sesi.progress.mistakes['zh:alur']?.wrong).toBe(2);
    await bukaAlamat(sesi, '/peta');
    expect(screen.getByRole('button', { name: 'Buku kesalahan, 1 soal' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Ulangan kosakata · 1 kartu' })).toBeTruthy();
    expect(sesi.library.semuaKartu().map((k) => [k.word, k.asal])).toEqual([['人', 'materi']]);
    expect((await bukaAlamat(sesi, '/unit/u1')).akar.querySelector('.kartu-ujian')).not.toBeNull();
  });
});
