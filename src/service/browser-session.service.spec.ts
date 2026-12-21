// Tes penyusunan sesi browser: pengenalan ucapan dipasang menurut kemampuan jendela, dan pembuka kunci suara.
import { describe, expect, it } from 'vitest';
import { MemoryStorage } from '@base/security/storage.service';
import { buatSesiBrowser } from './browser-session.service';
import { PwaService, type WadahPekerja } from './pwa.service';
import type { MesinPengenal } from './recognition.service';

/** Sesi dengan penyimpanan memori, tanpa suara dan tanpa pemutar nyata. */
const buat = (tambahan: Parameters<typeof buatSesiBrowser>[0] = {}) =>
  buatSesiBrowser({ storage: new MemoryStorage(), mesin: null, buatPemutar: () => ({ play: () => Promise.resolve(), pause() {}, currentTime: 0, volume: 1 }) as never, ...tambahan });

describe('buatSesiBrowser', () => {
  it('jendela tanpa SpeechRecognition: pengenalan tidak didukung dan soal bicara mati walau Dewasa', () => {
    const { session } = buat({ win: {} as Window });
    session.modes.chooseAdult();
    expect(session.recognizer.supported).toBe(false);
    expect(session.speakingOff).toBe(true);
  });

  it('jendela dengan webkitSpeechRecognition: pengenalan didukung dan soal bicara menyala di Dewasa saja', () => {
    class Mesin { }
    const win = { webkitSpeechRecognition: Mesin, addEventListener() {}, removeEventListener() {} } as unknown as Window;
    const { session } = buat({ win });
    expect(session.recognizer.supported).toBe(true);
    expect(session.speakingOff).toBe(true); // belum memilih mode = Anak
    session.modes.chooseAdult();
    expect(session.speakingOff).toBe(false);
  });

  it('mesin pengenal bisa diganti lewat bahan', () => {
    const { session } = buat({ mesinPengenal: () => ({}) as MesinPengenal });
    expect(session.recognizer.supported).toBe(true);
    expect(buat({ mesinPengenal: null }).session.recognizer.supported).toBe(false);
  });
});

describe('buatSesiBrowser: PWA', () => {
  it('sebelum mulaiPwa() tidak ada pendaftaran; mulaiPwa() mendaftarkan sw.js lewat navigator.serviceWorker jendela', async () => {
    const terdaftar: string[] = [];
    const wadah = { controller: null, register: (u: string) => { terdaftar.push(u); return Promise.resolve({ installing: null, waiting: null, active: { state: 'activated' }, addEventListener() {}, update: () => Promise.resolve() }); }, addEventListener() {} } as unknown as WadahPekerja;
    const win = { navigator: { serviceWorker: wadah, userAgent: 'x' }, document: { addEventListener() {}, visibilityState: 'visible' } } as unknown as Window;
    const { session, mulaiPwa } = buat({ win });
    expect(session.pwa.status).toBe('tidak-aktif');
    expect(terdaftar).toEqual([]);
    mulaiPwa();
    await Promise.resolve(); await Promise.resolve();
    expect(terdaftar).toEqual(['./sw.js']);
    expect(session.pwa.status).toBe('siap-offline');
  });

  it('jendela tanpa service worker: mulaiPwa() aman dan status tetap tidak-aktif', () => {
    const { session, mulaiPwa } = buat({ win: {} as Window });
    mulaiPwa();
    expect(session.pwa.status).toBe('tidak-aktif');
  });

  it('PWA bisa diganti lewat bahan', () => {
    const pwa = new PwaService({ wadah: null });
    expect(buat({ pwa, win: {} as Window }).session.pwa).toBe(pwa);
  });

  it('petunjuk pasang memakai userAgent jendela: iPhone tampil, lainnya tidak', () => {
    const iphone = { navigator: { userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X)', maxTouchPoints: 5 }, matchMedia: () => ({ matches: false }) } as unknown as Window;
    expect(buat({ win: iphone }).session.petunjukPasang.tampil).toBe(true);
    expect(buat({ win: {} as Window }).session.petunjukPasang.tampil).toBe(false);
  });
});

describe('buatSesiBrowser: tab lain', () => {
  it('peristiwa storage (dan halaman dipulihkan) membuat sesi membaca ulang data', () => {
    const storage = new MemoryStorage();
    const win = Object.assign(new EventTarget(), {}) as unknown as Window;
    const { session } = buat({ win, storage });
    const lain = buat({ storage }).session;
    lain.progress.addXP(4);
    win.dispatchEvent(new Event('storage'));
    expect(session.progress.xp).toBe(4);
    lain.modes.chooseAdult();
    win.dispatchEvent(new Event('pageshow'));
    expect(session.modes.mode).toBe('dewasa');
  });
});
