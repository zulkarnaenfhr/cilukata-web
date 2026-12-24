// Tes Video Call dengan pengenal ucapan ASLI (`RecognitionService`) dan mesin peramban palsu yang meniru Safari:
// setelah diminta berhenti, mesin kadang tidak pernah mengirim `onend`. Yang diuji: giliran tetap berjalan, mikrofon
// dinyalakan lagi di tiap giliran dan dilepas sesudahnya, dan layar tidak menggantung bila tidak ada ucapan sama sekali.
// Tes ini menangkap bug "kadang bisa kadang tidak merespons" yang tidak terlihat di tes dengan pengenal palsu.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act } from '@testing-library/react';
import { bukaAlamat, ketuk, klik, majuWaktu, tutupSemua } from '@base/helper/testing/main-soal.testing';
import { sesiUji } from '@base/helper/testing/sesi.testing';
import { CADANGAN_SIAP, RecognitionService, TUNGGU_SELESAI, type MesinPengenal, type PeristiwaHasil } from '@service/recognition.service';
import { LAMA_PIKIR } from './telepon.hook';

beforeEach(() => { vi.useFakeTimers(); });
afterEach(async () => { vi.useRealTimers(); vi.unstubAllGlobals(); await tutupSemua(); });

/** Mesin peramban palsu. `stop` tidak mengirim `onend`, seperti yang terjadi di Safari (iPhone). */
class MesinSafari implements MesinPengenal {
  lang = '';
  continuous = true;
  interimResults = false;
  maxAlternatives = 1;
  onresult: ((e: PeristiwaHasil) => void) | null = null;
  onerror: ((e: { error: string }) => void) | null = null;
  onend: (() => void) | null = null;
  onstart: (() => void) | null = null;
  onaudiostart: (() => void) | null = null;
  /** Berapa kali mikrofon dinyalakan, diminta berhenti, dan dilepas. */
  dimulai = 0;
  dihentikan = 0;
  dibatalkan = 0;
  start(): void { this.dimulai++; }
  stop(): void { this.dihentikan++; }
  abort(): void { this.dibatalkan++; }
  /** Pelajar mengucapkan sesuatu. */
  bicara(teks: string): void { this.onresult?.({ results: [[{ transcript: teks }]] }); }
}

/** Semua mesin yang pernah dibuat selama tes (satu per giliran). */
let mesin: MesinSafari[] = [];
const pengenal = (): RecognitionService => new RecognitionService(() => { const m = new MesinSafari(); mesin.push(m); return m; }, () => {});

/** Membiarkan promise yang menunggu hasil mikrofon berjalan sampai selesai. */
const mikrotask = (): Promise<void> => act(async () => { for (let i = 0; i < 10; i++) await Promise.resolve(); });

describe('Video Call dengan pengenal ucapan asli (Safari)', () => {
  beforeEach(() => { mesin = []; });

  it('tiga giliran berturut-turut: tiap giliran mendengar, mikrofon dilepas, dan tokoh tetap menjawab', async () => {
    const sesi = sesiUji({ recognizer: pengenal() });
    sesi.modes.chooseAdult();
    const { akar } = await bukaAlamat(sesi, '/panggilan/lina/b1');
    majuWaktu(1800);
    act(() => { sesi.suara.selesaiBicara(); });

    // Panggilan b1 berakhir sendiri setelah beberapa giliran; tes berhenti saat layar "Panggilan selesai" muncul.
    let giliran = 0;
    while (!akar.textContent?.includes('Panggilan selesai') && giliran < 10) {
      giliran++;
      klik(akar, 'Bantuan');
      const contoh = akar.querySelector('.telepon__contoh .hanzi')!.textContent!;
      ketuk(akar.querySelector('.tombol-mik'));

      // Giliran ini mendengarkan dengan mesin baru.
      expect(mesin).toHaveLength(giliran);
      const m = mesin[giliran - 1]!;
      expect(m.dimulai).toBe(1);

      // Pelajar bicara, berpikir lama (mikrofon tetap mendengar), lalu mengetuk. Safari tidak mengirim onend setelah stop.
      act(() => { m.bicara(contoh); });
      majuWaktu(10000);
      expect(m.dihentikan).toBe(0);
      ketuk(akar.querySelector('.tombol-mik'));
      expect(m.dihentikan).toBe(1);
      majuWaktu(TUNGGU_SELESAI);
      await mikrotask();
      majuWaktu(LAMA_PIKIR);

      // Mikrofon dilepas, jawaban tercatat, dan tokoh bicara lagi.
      expect(m.dibatalkan).toBeGreaterThanOrEqual(1);
      expect(akar.querySelector('.telepon__jawabanmu')!.textContent).toContain(contoh);
      act(() => { sesi.suara.selesaiBicara(); });
      if (akar.textContent?.includes('Panggilan selesai')) break;
      expect(akar.querySelector('.tombol-mik')).not.toBeNull();
    }
    // Setiap giliran pelajar punya mesin sendiri dan dilepas; panggilan memang sampai selesai.
    expect(giliran).toBeGreaterThanOrEqual(2);
    expect(mesin).toHaveLength(giliran);
    expect(mesin.every((m) => m.dimulai === 1 && m.dibatalkan >= 1)).toBe(true);
    expect(akar.textContent).toContain('Panggilan selesai');
  });

  it('tidak ada ucapan sama sekali dan Safari diam: layar tidak menggantung, pesan muncul, dan bisa coba lagi', async () => {
    const sesi = sesiUji({ recognizer: pengenal() });
    sesi.modes.chooseAdult();
    const { akar } = await bukaAlamat(sesi, '/panggilan/lina/b1');
    majuWaktu(1800);
    act(() => { sesi.suara.selesaiBicara(); });

    ketuk(akar.querySelector('.tombol-mik'));
    majuWaktu(10000);
    ketuk(akar.querySelector('.tombol-mik'));
    majuWaktu(TUNGGU_SELESAI);
    await mikrotask();

    expect(mesin[0]!.dihentikan).toBe(1);
    expect(mesin[0]!.dibatalkan).toBeGreaterThanOrEqual(1);
    expect(akar.textContent).toContain('Aku belum mendengar apa-apa');
    // Masih bisa mencoba lagi.
    ketuk(akar.querySelector('.tombol-mik'));
    expect(mesin).toHaveLength(2);
    expect(mesin[1]!.dimulai).toBe(1);
  });

  it.each(['audio-capture', 'service-not-allowed'])('galat %s: pesan muncul, tombol mikrofon tetap ada dan bisa dipakai lagi', async (galat) => {
    const sesi = sesiUji({ recognizer: pengenal() });
    sesi.modes.chooseAdult();
    const { akar } = await bukaAlamat(sesi, '/panggilan/lina/b1');
    majuWaktu(1800);
    act(() => { sesi.suara.selesaiBicara(); });

    ketuk(akar.querySelector('.tombol-mik'));
    act(() => { mesin[0]!.onerror?.({ error: galat }); mesin[0]!.onend?.(); });
    await mikrotask();

    expect(akar.textContent).toContain('Mikrofon belum bisa dipakai');
    ketuk(akar.querySelector('.tombol-mik'));
    expect(mesin).toHaveLength(2);
  });

  it('suara tokoh yang tidak pernah mengirim selesai: ketukan memotong suara lalu mendengarkan', async () => {
    const suara = { speaking: true, pending: false, cancel: vi.fn(() => { suara.speaking = false; }) };
    vi.stubGlobal('speechSynthesis', suara);
    const sesi = sesiUji({ recognizer: pengenal() });
    sesi.modes.chooseAdult();
    const { akar } = await bukaAlamat(sesi, '/panggilan/lina/b1');
    majuWaktu(1800);
    // `selesaiBicara` sengaja tidak dipanggil: tokoh masih dianggap bicara.
    const contoh = '我很好';
    expect(akar.querySelector<HTMLButtonElement>('.tombol-mik')!.disabled).toBe(false);
    ketuk(akar.querySelector('.tombol-mik'));
    expect(suara.cancel).toHaveBeenCalledTimes(1);
    expect(mesin[0]!.dimulai).toBe(1);
    expect(akar.querySelector('.tokoh')!.getAttribute('data-bicara')).toBe('tidak');

    // Pemberitahuan suara yang datang terlambat (dan perkiraan lama bacaan) tidak mengganggu giliran ini.
    act(() => { sesi.suara.selesaiBicara(); });
    act(() => { mesin[0]!.bicara(contoh); });
    majuWaktu(1000);
    ketuk(akar.querySelector('.tombol-mik'));
    majuWaktu(TUNGGU_SELESAI);
    await mikrotask();
    majuWaktu(LAMA_PIKIR);
    expect(akar.querySelector('.telepon__jawabanmu')!.textContent).toContain(contoh);
  });

  it('kalimat penutup panggilan tidak bisa dipotong dengan mikrofon', async () => {
    const sesi = sesiUji({ recognizer: pengenal() });
    sesi.modes.chooseAdult();
    const { akar } = await bukaAlamat(sesi, '/panggilan/lina/b1');
    majuWaktu(1800);
    act(() => { sesi.suara.selesaiBicara(); });
    let mati = false;
    for (let i = 0; i < 10 && !mati; i++) {
      klik(akar, 'Bantuan');
      klik(akar.querySelector('.telepon__contoh')!, 'Pakai');
      majuWaktu(LAMA_PIKIR);
      mati = akar.querySelector<HTMLButtonElement>('.tombol-mik')!.disabled;
      if (!mati) act(() => { sesi.suara.selesaiBicara(); });
    }
    expect(mati).toBe(true);
    act(() => { sesi.suara.selesaiBicara(); });
    expect(akar.textContent).toContain('Panggilan selesai');
  });

  it('ketuk kedua kurang dari 1 detik diabaikan; sesudahnya menghentikan', async () => {
    const sesi = sesiUji({ recognizer: pengenal() });
    sesi.modes.chooseAdult();
    const { akar } = await bukaAlamat(sesi, '/panggilan/lina/b1');
    majuWaktu(1800);
    act(() => { sesi.suara.selesaiBicara(); });
    ketuk(akar.querySelector('.tombol-mik'));
    majuWaktu(999);
    ketuk(akar.querySelector('.tombol-mik'));
    expect(mesin[0]!.dihentikan).toBe(0);
    expect(akar.querySelector('.tombol-mik')!.getAttribute('data-merekam')).toBe('ya');
    majuWaktu(1);
    ketuk(akar.querySelector('.tombol-mik'));
    expect(mesin[0]!.dihentikan).toBe(1);
    expect(mesin).toHaveLength(1);
  });

  /** Membuka panggilan, menunggu giliran pelajar, lalu menyalakan mikrofon. */
  async function mulaiRekam(): Promise<HTMLElement> {
    const sesi = sesiUji({ recognizer: pengenal() });
    sesi.modes.chooseAdult();
    const { akar } = await bukaAlamat(sesi, '/panggilan/lina/b1');
    majuWaktu(1800);
    act(() => { sesi.suara.selesaiBicara(); });
    ketuk(akar.querySelector('.tombol-mik'));
    return akar;
  }
  const status = (akar: HTMLElement): string => akar.querySelector('.telepon__sementara')!.textContent!;

  it('"Tunggu..." sampai suara masuk, baru "Mendengarkan..."', async () => {
    const akar = await mulaiRekam();
    expect(status(akar)).toBe('Tunggu...');
    act(() => { mesin[0]!.onaudiostart?.(); });
    expect(status(akar)).toBe('Mendengarkan... ketuk mikrofon kalau sudah selesai');
    // Giliran berikutnya menunggu lagi.
    majuWaktu(1000);
    ketuk(akar.querySelector('.tombol-mik'));
    majuWaktu(TUNGGU_SELESAI);
    await mikrotask();
    ketuk(akar.querySelector('.tombol-mik'));
    expect(status(akar)).toBe('Tunggu...');
  });

  it('mesin tanpa onaudiostart: "Mendengarkan..." menyusul sesudah onstart', async () => {
    const akar = await mulaiRekam();
    act(() => { mesin[0]!.onstart?.(); });
    expect(status(akar)).toBe('Tunggu...');
    majuWaktu(CADANGAN_SIAP);
    expect(status(akar)).toBe('Mendengarkan... ketuk mikrofon kalau sudah selesai');
  });
});
