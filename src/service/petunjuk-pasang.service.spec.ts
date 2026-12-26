// Tes petunjuk "Tambah ke Layar Utama": hanya iPhone/iPad, hanya di luar mode aplikasi, hilang selamanya setelah ditutup.
import { describe, expect, it, vi } from 'vitest';
import { MemoryStorage } from '@base/security/storage.service';
import { adalahIos, lingkunganDariJendela, PetunjukPasang, type LingkunganPasang } from './petunjuk-pasang.service';

const UA_IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1';
const UA_IPAD_MAC = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Safari/605.1.15';
const UA_ANDROID = 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Mobile Safari/537.36';

/** Lingkungan tiruan. */
const lingkungan = (userAgent: string, maxTouchPoints = 5, standalone = false): LingkunganPasang => ({ userAgent, maxTouchPoints, standalone });

describe('adalahIos', () => {
  it('iPhone dan iPad (iPadOS menyamar sebagai Mac tetapi punya layar sentuh) dikenali; Mac biasa dan Android tidak', () => {
    expect(adalahIos(lingkungan(UA_IPHONE))).toBe(true);
    expect(adalahIos(lingkungan(UA_IPAD_MAC, 5))).toBe(true);
    expect(adalahIos(lingkungan(UA_IPAD_MAC, 0))).toBe(false);
    expect(adalahIos(lingkungan(UA_ANDROID))).toBe(false);
  });
});

describe('PetunjukPasang', () => {
  it('tampil di iPhone dan Android yang membuka lewat browser; tidak di Mac atau mode aplikasi', () => {
    expect(new PetunjukPasang(new MemoryStorage(), () => lingkungan(UA_IPHONE)).tampil).toBe(true);
    expect(new PetunjukPasang(new MemoryStorage(), () => lingkungan(UA_ANDROID)).tampil).toBe(true);
    expect(new PetunjukPasang(new MemoryStorage(), () => lingkungan(UA_IPAD_MAC, 0)).tampil).toBe(false);
    expect(new PetunjukPasang(new MemoryStorage(), () => lingkungan(UA_IPHONE, 5, true)).tampil).toBe(false);
  });

  it('ditutup: hilang, memberi tahu layar, dan tetap hilang di sesi berikutnya', () => {
    const simpan = new MemoryStorage();
    const a = new PetunjukPasang(simpan, () => lingkungan(UA_IPHONE));
    const dengar = vi.fn();
    a.subscribe(dengar);
    a.tutup();
    expect(a.tampil).toBe(false);
    expect(dengar).toHaveBeenCalledTimes(1);
    expect(new PetunjukPasang(simpan, () => lingkungan(UA_IPHONE)).tampil).toBe(false);
  });

  it('data tersimpan rusak: petunjuk tampil lagi (aman) tanpa galat', () => {
    const simpan = new MemoryStorage();
    simpan.setItem('cilukata.petunjuk-pasang.v1', '{bukan json');
    expect(new PetunjukPasang(simpan, () => lingkungan(UA_IPHONE)).tampil).toBe(true);
  });
});

describe('cara memasang', () => {
  const buat = (ua: string, sentuh = 5, standalone = false): PetunjukPasang => new PetunjukPasang(new MemoryStorage(), () => lingkungan(ua, sentuh, standalone));

  it('sesuai perangkat: iPhone, Android, komputer, dan yang sudah terpasang', () => {
    expect(buat(UA_IPHONE).cara).toBe('ios');
    expect(buat(UA_ANDROID).cara).toBe('android');
    expect(buat(UA_IPAD_MAC, 0).cara).toBe('desktop');
    expect(buat(UA_IPHONE, 5, true).cara).toBe('terpasang');
  });

  it('browser di dalam Instagram, Threads, atau TikTok diarahkan ke Safari atau Chrome', () => {
    expect(buat(`${UA_IPHONE} Instagram 300.0`).cara).toBe('dalam-aplikasi');
    expect(buat(`${UA_IPHONE} Barcelona 355.0.0`).cara).toBe('dalam-aplikasi');
    expect(buat(`${UA_ANDROID} musical_ly_2023 BytedanceWebview`).cara).toBe('dalam-aplikasi');
  });

  it('tawaran dari browser dipakai sekali; diterima berarti terpasang, ditolak kembali ke langkah manual', async () => {
    for (const [outcome, sesudah] of [['accepted', 'terpasang'], ['dismissed', 'android']] as const) {
      const p = buat(UA_ANDROID);
      const prompt = vi.fn(async () => {});
      p.tangkap({ prompt, userChoice: Promise.resolve({ outcome }) });
      expect(p.cara).toBe('langsung');
      await p.pasang();
      expect(prompt).toHaveBeenCalledTimes(1);
      expect(p.cara).toBe(sesudah);
    }
  });
});

describe('lingkunganDariJendela', () => {
  it('membaca userAgent, titik sentuh, dan mode aplikasi (navigator.standalone atau display-mode)', () => {
    const win = { navigator: { userAgent: UA_IPHONE, maxTouchPoints: 5, standalone: true }, matchMedia: () => ({ matches: false }) } as unknown as Window;
    expect(lingkunganDariJendela(win)).toEqual({ userAgent: UA_IPHONE, maxTouchPoints: 5, standalone: true });
    const win2 = { navigator: { userAgent: UA_ANDROID }, matchMedia: () => ({ matches: true }) } as unknown as Window;
    expect(lingkunganDariJendela(win2)).toEqual({ userAgent: UA_ANDROID, maxTouchPoints: 0, standalone: true });
    expect(lingkunganDariJendela({} as Window)).toEqual({ userAgent: '', maxTouchPoints: 0, standalone: false });
  });
});
