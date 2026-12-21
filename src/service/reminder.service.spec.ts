// Tes pengingat harian: hanya saat jamnya terlewati selagi halaman terbuka, sekali sehari, dan tidak bila target tercapai.
import { describe, expect, it, vi } from 'vitest';
import type { IzinNotif, NotifPort } from '@base/entity/notif-port.model';
import { MemoryStorage } from '@base/security/storage.service';
import { ProgressStore } from './progress-store.service';
import { buatNotifBrowser, hariKe, JEDA_PERIKSA, Pengingat, pesanPengingat } from './reminder.service';

/** Notifikasi palsu yang mencatat kiriman. */
function palsu(izin: IzinNotif = 'granted') {
  const kiriman: [string, string][] = [];
  const notif: NotifPort = { didukung: true, izin: () => izin, minta: async () => izin, tampilkan: async (j, i) => { kiriman.push([j, i]); } };
  return { notif, kiriman };
}

/** Pengingat menyala jam 19.00, halaman dibuka jam 18.00. */
function buat(izin: IzinNotif = 'granted') {
  const jam = { kini: new Date(2026, 11, 21, 18, 0) };
  const storage = new MemoryStorage();
  const progress = new ProgressStore({ storage, clock: () => jam.kini });
  progress.setReminderOn(true);
  const p = palsu(izin);
  const pengingat = new Pengingat({ storage, notif: p.notif, progress });
  const pukul = (j: number, m = 0, hari = 21) => { jam.kini = new Date(2026, 11, hari, j, m); return pengingat.periksa(); };
  return { jam, storage, progress, pengingat, pukul, kiriman: p.kiriman };
}

describe('pengingat harian', () => {
  it('pesan bergantian menurut urutan hari, memakai nama bahasa, tanpa ajakan Video Call', () => {
    expect(hariKe(new Date(2026, 0, 1))).toBe(1);
    expect(hariKe(new Date(2026, 11, 31))).toBe(365);
    const semua = Array.from({ length: 6 }, (_, i) => pesanPengingat(new Date(2026, 0, 6 + i), 'mandarin'));
    expect(new Set(semua.map((s) => s.judul)).size).toBe(6);
    expect(semua[0]).toEqual({ judul: 'Ada kata yang ngumpet', isi: 'Mau intip satu pelajaran Mandarin?' });
    expect(semua.map((s) => s.isi).join()).not.toContain('Video Call');
  });

  it('terkirim sekali saat jamnya terlewati; besok terkirim lagi', async () => {
    const { pukul, kiriman } = buat();
    expect(await pukul(18, 59)).toBe(false);
    expect(await pukul(19, 0)).toBe(true);
    expect(await pukul(19, 1)).toBe(false);
    expect(kiriman).toHaveLength(1);
    expect(await pukul(19, 5, 22)).toBe(true);
    expect(kiriman).toHaveLength(2);
  });

  it('tidak terkirim bila halaman dibuka setelah jamnya, atau jam diubah ke waktu yang sudah lewat', async () => {
    const { jam, progress, pukul, kiriman } = buat();
    jam.kini = new Date(2026, 11, 21, 20, 0);
    progress.setReminderMinutes(19 * 60 + 30);
    expect(await pukul(20, 1)).toBe(false);
    progress.setReminderMinutes(20 * 60 + 30);
    expect(await pukul(20, 30)).toBe(true);
    expect(kiriman).toHaveLength(1);
  });

  it('tidak terkirim bila mati, izin dicabut, target tercapai, atau tab lain sudah mengirim', async () => {
    const mati = buat();
    mati.progress.setReminderOn(false);
    expect(await mati.pukul(19, 0)).toBe(false);

    expect(await buat('denied').pukul(19, 0)).toBe(false);

    const rajin = buat();
    rajin.progress.addXP(rajin.progress.dailyGoal);
    expect(await rajin.pukul(19, 0)).toBe(false);

    const dua = buat();
    const lain = new Pengingat({ storage: dua.storage, notif: palsu().notif, progress: dua.progress });
    dua.jam.kini = new Date(2026, 11, 21, 19, 0);
    expect(await lain.periksa()).toBe(true);
    expect(await dua.pengingat.periksa()).toBe(false);
  });

  it('tidak menulis ke data kemajuan, jadi tab lama tidak menimpa hasil tab lain', async () => {
    const { storage, pukul } = buat();
    const tabLain = new ProgressStore({ storage, clock: () => new Date(2026, 11, 21, 18, 30) });
    tabLain.addXP(5);
    const sebelum = storage.getItem('cilukata.progress.v1');
    expect(await pukul(19, 0)).toBe(true);
    expect(storage.getItem('cilukata.progress.v1')).toBe(sebelum);
  });

  it('mulai(): memeriksa berkala dan saat tab dilihat lagi, bisa dihentikan', () => {
    const { pengingat } = buat();
    const periksa = vi.spyOn(pengingat, 'periksa').mockResolvedValue(false);
    vi.useFakeTimers();
    const berhenti = pengingat.mulai(window);
    vi.advanceTimersByTime(JEDA_PERIKSA * 2);
    document.dispatchEvent(new Event('visibilitychange'));
    expect(periksa).toHaveBeenCalledTimes(3);
    berhenti();
    vi.advanceTimersByTime(JEDA_PERIKSA);
    document.dispatchEvent(new Event('visibilitychange'));
    expect(periksa).toHaveBeenCalledTimes(3);
    vi.useRealTimers();
  });

  it('notifikasi browser: tanpa API tidak didukung; dengan service worker lewat registrasinya', async () => {
    expect(buatNotifBrowser({} as Window).didukung).toBe(false);
    const show = vi.fn(async () => {});
    const win = { Notification: { permission: 'granted' }, navigator: { serviceWorker: { getRegistration: async () => ({ showNotification: show }) } } } as unknown as Window;
    const notif = buatNotifBrowser(win);
    expect([notif.didukung, notif.izin()]).toEqual([true, 'granted']);
    await notif.tampilkan('a', 'b');
    expect(show).toHaveBeenCalledWith('a', { body: 'b', tag: 'cilukata-pengingat' });
  });
});
